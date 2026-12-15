import { Role } from '@prisma/client';
import { verifyPassword } from 'better-auth/crypto';
import { NextRequest } from 'next/server';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GET as getAuditRoute } from '@/app/api/v1/admin/audit/route';
import { PATCH as patchUserRoute } from '@/app/api/v1/admin/users/[id]/route';
import { GET as getUsersRoute, POST as postUsersRoute } from '@/app/api/v1/admin/users/route';
import {
  escapeCsvCell,
  exportAuditLogsCsvForAdmin,
  listAuditLogsForAdmin,
} from '@/modules/audit/dal';
import { writeAuditLog } from '@/modules/audit/service';
import {
  createStaffUser,
  getStaffDirectoryForAdmin,
  updateStaffUser,
} from '@/modules/users/service';
import type { StaffSessionUser } from '@/server/auth/guard';
import { ConflictError, ForbiddenError } from '@/server/http/errors';
import { createTestPrismaClient, resetTestDatabase } from '../helpers/test-db';

const db = createTestPrismaClient();

let adminActor: StaffSessionUser;
let editorActor: StaffSessionUser;

describe('Staff Users RBAC, last-active-ADMIN lockout guard, and Security Audit Log', () => {
  beforeAll(async () => {
    await resetTestDatabase(db);

    const admin = await db.user.create({
      data: {
        name: 'Primary Admin',
        email: 'primary-admin@beyondai.edu',
        role: Role.ADMIN,
        isActive: true,
      },
    });

    const editor = await db.user.create({
      data: {
        name: 'Campus Editor',
        email: 'campus-editor@beyondai.edu',
        role: Role.EDITOR,
        isActive: true,
      },
    });

    adminActor = {
      id: admin.id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
      isActive: admin.isActive,
    };

    editorActor = {
      id: editor.id,
      name: editor.name,
      email: editor.email,
      role: editor.role,
      isActive: editor.isActive,
    };
  });

  afterAll(async () => {
    await resetTestDatabase(db);
    await db.$disconnect();
  });

  it('rejects unauthenticated requests with 401 and EDITOR governance calls with 403', async () => {
    expect(
      (await getUsersRoute(new NextRequest('http://localhost:3000/api/v1/admin/users'))).status,
    ).toBe(401);

    expect(
      (
        await postUsersRoute(
          new NextRequest('http://localhost:3000/api/v1/admin/users', {
            method: 'POST',
            headers: {
              host: 'localhost:3000',
              origin: 'http://localhost:3000',
              'content-type': 'application/json',
            },
            body: JSON.stringify({ name: 'Unauthorized' }),
          }),
        )
      ).status,
    ).toBe(401);

    expect(
      (
        await patchUserRoute(
          new NextRequest(`http://localhost:3000/api/v1/admin/users/${editorActor.id}`, {
            method: 'PATCH',
            headers: {
              host: 'localhost:3000',
              origin: 'http://localhost:3000',
              'content-type': 'application/json',
            },
            body: JSON.stringify({ role: 'ADMIN' }),
          }),
          { params: Promise.resolve({ id: editorActor.id }) },
        )
      ).status,
    ).toBe(401);

    expect(
      (await getAuditRoute(new NextRequest('http://localhost:3000/api/v1/admin/audit'))).status,
    ).toBe(401);

    // EDITOR is strictly blocked (403 ForbiddenError) in server-only service/DAL layer
    await expect(getStaffDirectoryForAdmin(editorActor)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(
      createStaffUser(
        {
          name: 'Blocked Hire',
          email: 'blocked@beyondai.edu',
          role: 'EDITOR',
          password: 'ValidPassword2026!',
        },
        editorActor,
      ),
    ).rejects.toBeInstanceOf(ForbiddenError);
    await expect(
      updateStaffUser(adminActor.id, { role: 'EDITOR' }, editorActor),
    ).rejects.toBeInstanceOf(ForbiddenError);
    await expect(listAuditLogsForAdmin(editorActor)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(exportAuditLogsCsvForAdmin(editorActor)).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('creates hashed staff accounts returning strict StaffDTO, enforces last-active-ADMIN lockout guard, and revokes sessions on deactivate', async () => {
    const rawPassword = 'NewEditor-Password-2026!';
    const created = await createStaffUser(
      {
        name: 'Jordan Cruz',
        email: 'jordan.cruz@beyondai.edu',
        role: 'EDITOR',
        password: rawPassword,
      },
      adminActor,
    );

    // Strict StaffDTO projection: never exposes password, accounts, or sessions
    expect(created.email).toBe('jordan.cruz@beyondai.edu');
    expect(created.role).toBe('EDITOR');
    expect('password' in created).toBe(false);
    expect('passwordHash' in created).toBe(false);
    expect('accounts' in created).toBe(false);

    // Better Auth credential account stored with scrypt hash
    const credAccount = await db.account.findFirst({
      where: { userId: created.id, providerId: 'credential' },
    });
    expect(credAccount?.password).toBeTruthy();
    expect(await verifyPassword({ hash: credAccount!.password!, password: rawPassword })).toBe(
      true,
    );

    // Duplicate email rejected with 409 ConflictError
    await expect(
      createStaffUser(
        {
          name: 'Duplicate Jordan',
          email: 'jordan.cruz@beyondai.edu',
          role: 'EDITOR',
          password: 'AnotherPassword2026!',
        },
        adminActor,
      ),
    ).rejects.toBeInstanceOf(ConflictError);

    // Last-active-ADMIN lockout guard blocks demoting or deactivating the sole active admin
    await expect(
      updateStaffUser(adminActor.id, { role: 'EDITOR' }, adminActor),
    ).rejects.toBeInstanceOf(ConflictError);
    await expect(
      updateStaffUser(adminActor.id, { isActive: false }, adminActor),
    ).rejects.toBeInstanceOf(ConflictError);

    // Promote Jordan to ADMIN -> now 2 active admins exist
    const promoted = await updateStaffUser(created.id, { role: 'ADMIN' }, adminActor);
    expect(promoted.role).toBe('ADMIN');

    // Create a mock session for Jordan and verify deactivation revokes it immediately
    await db.session.create({
      data: {
        token: 'test-session-token-jordan',
        userId: created.id,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });
    expect(await db.session.count({ where: { userId: created.id } })).toBe(1);

    const deactivated = await updateStaffUser(created.id, { isActive: false }, adminActor);
    expect(deactivated.isActive).toBe(false);
    expect(await db.session.count({ where: { userId: created.id } })).toBe(0);

    // Back to 1 active ADMIN -> lockout guard protects primary admin again
    await expect(
      updateStaffUser(adminActor.id, { role: 'EDITOR' }, adminActor),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('filters read-only AuditLog entries and neutralizes CSV formula injection in exports', async () => {
    await writeAuditLog({
      actorId: adminActor.id,
      actorEmail: adminActor.email,
      actorRole: Role.ADMIN,
      action: 'LOGIN_FAILED',
      entityType: 'Auth',
      summary: '=HYPERLINK("http://evil.test","Click") failed login test',
    });

    const authLogs = await listAuditLogsForAdmin(adminActor, {
      category: 'auth',
      search: 'failed login test',
    });
    expect(authLogs.totalCount).toBeGreaterThanOrEqual(1);
    expect(authLogs.logs[0]?.action).toBe('LOGIN_FAILED');

    const roleLogs = await listAuditLogsForAdmin(adminActor, { category: 'role' });
    const roleActions = roleLogs.logs.map((l) => l.action);
    expect(roleActions).toContain('STAFF_CREATED');
    expect(roleActions).toContain('ROLE_CHANGE');
    expect(roleActions).toContain('STAFF_DEACTIVATED');

    // CSV formula-injection protection
    expect(escapeCsvCell('=SUM(A1:A5)')).toBe(`"'=SUM(A1:A5)"`);
    expect(escapeCsvCell('+1+1')).toBe(`"'+1+1"`);
    expect(escapeCsvCell('-cmd')).toBe(`"'-cmd"`);
    expect(escapeCsvCell('@evil')).toBe(`"'@evil"`);

    const csv = await exportAuditLogsCsvForAdmin(adminActor, { category: 'auth' });
    expect(csv).toContain('Timestamp');
    expect(csv).toContain(`"'=HYPERLINK(""http://evil.test"",""Click"") failed login test"`);
  });
});
