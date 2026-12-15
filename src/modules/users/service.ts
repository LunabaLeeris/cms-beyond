import 'server-only';

import { Role } from '@prisma/client';
import { hashPassword } from 'better-auth/crypto';
import { prisma } from '@/server/db/prisma';
import { assertStaffRole, type StaffSessionUser } from '@/server/auth/guard';
import {
  ConflictError,
  NotFoundError,
  ValidationError,
  type FieldErrorDetail,
} from '@/server/http/errors';
import { writeAuditLog } from '@/modules/audit/service';
import { getStaffUserById, listStaffUsers, type StaffDTO, type StaffListSnapshot } from './dal';
import { staffCreateSchema, staffUpdateSchema } from './schema';

function zodIssuesToDetails(
  issues: Array<{ path: (string | number | symbol)[]; message: string }>,
): FieldErrorDetail[] {
  return issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.map(String).join('.') : 'body',
    message: issue.message,
  }));
}

export async function getStaffDirectoryForAdmin(
  actor: StaffSessionUser,
): Promise<StaffListSnapshot> {
  assertStaffRole(actor, Role.ADMIN);
  return listStaffUsers();
}

export async function createStaffUser(
  rawInput: unknown,
  actor: StaffSessionUser,
): Promise<StaffDTO> {
  assertStaffRole(actor, Role.ADMIN);

  const parsed = staffCreateSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(
      'Invalid staff account details',
      zodIssuesToDetails(parsed.error.issues),
    );
  }

  const normalizedEmail = parsed.data.email.toLowerCase();
  const existing = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  });
  if (existing) {
    throw new ConflictError(`A staff account with email "${normalizedEmail}" already exists.`);
  }

  const passwordHash = await hashPassword(parsed.data.password);

  const created = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        name: parsed.data.name,
        email: normalizedEmail,
        emailVerified: true,
        role: parsed.data.role as Role,
        isActive: true,
      },
      select: { id: true },
    });

    await tx.account.create({
      data: {
        accountId: user.id,
        providerId: 'credential',
        userId: user.id,
        password: passwordHash,
      },
    });

    return user;
  });

  await writeAuditLog({
    actorId: actor.id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: 'STAFF_CREATED',
    entityType: 'User',
    entityId: created.id,
    summary: `Created ${parsed.data.role} staff account for ${normalizedEmail}`,
    metadata: {
      targetEmail: normalizedEmail,
      assignedRole: parsed.data.role,
    },
  });

  const dto = await getStaffUserById(created.id);
  if (!dto) {
    throw new NotFoundError('Created staff account could not be loaded.');
  }
  return dto;
}

export async function updateStaffUser(
  id: string,
  rawInput: unknown,
  actor: StaffSessionUser,
): Promise<StaffDTO> {
  assertStaffRole(actor, Role.ADMIN);

  const parsed = staffUpdateSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(
      'Invalid staff account update',
      zodIssuesToDetails(parsed.error.issues),
    );
  }

  const existing = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
    },
  });
  if (!existing) {
    throw new NotFoundError('Staff user not found.');
  }

  const nextRole = (parsed.data.role as Role | undefined) ?? existing.role;
  const nextIsActive = parsed.data.isActive ?? existing.isActive;

  // Guard 1: Prevent an admin from deactivating their own active account
  if (existing.id === actor.id && nextIsActive === false) {
    throw new ConflictError('You cannot deactivate your own active administrator account.');
  }

  // Guard 2: Prevent demoting or deactivating the last active ADMIN account
  const isCurrentlyActiveAdmin = existing.role === Role.ADMIN && existing.isActive;
  const willRemainActiveAdmin = nextRole === Role.ADMIN && nextIsActive;

  if (isCurrentlyActiveAdmin && !willRemainActiveAdmin) {
    const activeAdminCount = await prisma.user.count({
      where: {
        role: Role.ADMIN,
        isActive: true,
      },
    });

    if (activeAdminCount <= 1) {
      throw new ConflictError(
        'Cannot demote or deactivate the last active administrator account.',
      );
    }
  }

  const newPasswordHash = parsed.data.password ? await hashPassword(parsed.data.password) : null;

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.role !== undefined ? { role: parsed.data.role as Role } : {}),
        ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
      },
    });

    if (newPasswordHash) {
      const existingCredential = await tx.account.findFirst({
        where: { userId: id, providerId: 'credential' },
        select: { id: true },
      });

      if (existingCredential) {
        await tx.account.update({
          where: { id: existingCredential.id },
          data: { password: newPasswordHash },
        });
      } else {
        await tx.account.create({
          data: {
            accountId: id,
            providerId: 'credential',
            userId: id,
            password: newPasswordHash,
          },
        });
      }
    }

    // Revoke active sessions immediately when disabling an account or resetting password
    if (nextIsActive === false || newPasswordHash !== null) {
      await tx.session.deleteMany({ where: { userId: id } });
    }
  });

  const roleChanged = parsed.data.role !== undefined && parsed.data.role !== existing.role;
  const activeChanged =
    parsed.data.isActive !== undefined && parsed.data.isActive !== existing.isActive;

  let action = 'STAFF_UPDATED';
  let summary = `Updated staff profile for ${existing.email}`;

  if (activeChanged && !nextIsActive) {
    action = 'STAFF_DEACTIVATED';
    summary = `Deactivated staff account ${existing.email} and revoked active sessions`;
  } else if (activeChanged && nextIsActive) {
    action = 'STAFF_REACTIVATED';
    summary = `Reactivated staff account ${existing.email}`;
  } else if (roleChanged) {
    action = 'ROLE_CHANGE';
    summary = `Changed role for ${existing.email} from ${existing.role} to ${nextRole}`;
  } else if (newPasswordHash) {
    action = 'STAFF_PASSWORD_RESET';
    summary = `Reset password for ${existing.email} and revoked active sessions`;
  }

  await writeAuditLog({
    actorId: actor.id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action,
    entityType: 'User',
    entityId: existing.id,
    summary,
    metadata: {
      targetEmail: existing.email,
      previousRole: existing.role,
      nextRole,
      previousActive: existing.isActive,
      nextActive: nextIsActive,
      passwordReset: Boolean(newPasswordHash),
    },
  });

  const dto = await getStaffUserById(id);
  if (!dto) {
    throw new NotFoundError('Staff user not found.');
  }
  return dto;
}
