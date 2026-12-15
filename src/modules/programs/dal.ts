import 'server-only';
import { Prisma, type ContentStatus, type PrismaClient } from '@prisma/client';
import { slugify } from '@/lib/validation/url';
import type { StaffSessionUser } from '@/server/auth/guard';
import { prisma } from '@/server/db/prisma';
import { ConflictError, NotFoundError, ValidationError } from '@/server/http/errors';
import { parseProgramMetadata, type ProgramMetadata } from './metadata';
import type { ProgramCreateInput, ProgramUpdateInput } from './schema';

export interface AdminProgramDTO {
  id: string;
  slug: string;
  title: string;
  ageGroup: string;
  summary: string;
  bodyMarkdown: string;
  duration: string | null;
  format: string | null;
  imageUrl: string | null;
  imageAlt: string | null;
  metadata?: ProgramMetadata;
  status: ContentStatus;
  isFeatured: boolean;
  sortOrder: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

function mapProgram(row: {
  id: string;
  slug: string;
  title: string;
  ageGroup: string;
  summary: string;
  bodyMarkdown: string;
  duration: string | null;
  format: string | null;
  imageUrl: string | null;
  imageAlt: string | null;
  metadata?: Prisma.JsonValue | null;
  status: ContentStatus;
  isFeatured: boolean;
  sortOrder: number;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}): AdminProgramDTO {
  return {
    ...row,
    metadata: parseProgramMetadata(row.metadata),
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listAdminPrograms(db: PrismaClient = prisma): Promise<AdminProgramDTO[]> {
  const rows = await db.program.findMany({
    orderBy: [{ sortOrder: 'asc' }, { updatedAt: 'desc' }],
  });
  return rows.map(mapProgram);
}

export async function getAdminProgramById(
  id: string,
  db: PrismaClient = prisma,
): Promise<AdminProgramDTO> {
  const row = await db.program.findUnique({ where: { id } });
  if (!row) {
    throw new NotFoundError('Program not found');
  }
  return mapProgram(row);
}

export async function createAdminProgram(
  input: ProgramCreateInput,
  actor: StaffSessionUser,
  db: PrismaClient = prisma,
): Promise<AdminProgramDTO> {
  const resolvedSlug = input.slug?.trim() || slugify(input.title);
  if (resolvedSlug.length < 2) {
    throw new ValidationError('Unable to generate a valid slug from title', [
      { field: 'slug', message: 'Provide a slug of at least 2 lowercase characters' },
    ]);
  }

  const existingSlug = await db.program.findUnique({
    where: { slug: resolvedSlug },
    select: { id: true },
  });
  if (existingSlug) {
    throw new ConflictError(`A program with slug "${resolvedSlug}" already exists`);
  }

  try {
    const created = await db.$transaction(async (tx) => {
      const program = await tx.program.create({
        data: {
          title: input.title,
          slug: resolvedSlug,
          ageGroup: input.ageGroup,
          summary: input.summary,
          bodyMarkdown: input.bodyMarkdown,
          duration: input.duration || null,
          format: input.format || null,
          imageUrl: input.imageUrl ?? null,
          imageAlt: input.imageAlt || null,
          ...(input.metadata !== undefined
            ? { metadata: input.metadata as unknown as Prisma.InputJsonValue }
            : {}),
          status: input.status,
          isFeatured: input.isFeatured,
          sortOrder: input.sortOrder,
          publishedAt: input.status === 'PUBLISHED' ? new Date() : null,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          actorEmail: actor.email,
          actorRole: actor.role,
          action: input.status === 'PUBLISHED' ? 'PROGRAM_PUBLISHED' : 'PROGRAM_CREATED',
          entityType: 'Program',
          entityId: program.id,
          summary:
            input.status === 'PUBLISHED'
              ? `Published program: ${program.title}`
              : `Saved draft program: ${program.title}`,
          metadata: { slug: program.slug, status: program.status, ageGroup: program.ageGroup },
        },
      });

      return program;
    });

    return mapProgram(created);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new ConflictError(`A program with slug "${resolvedSlug}" already exists`);
    }
    throw error;
  }
}

export async function updateAdminProgram(
  id: string,
  input: ProgramUpdateInput,
  actor: StaffSessionUser,
  db: PrismaClient = prisma,
): Promise<AdminProgramDTO> {
  const existing = await db.program.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('Program not found');
  }

  const nextSlug = input.slug !== undefined ? input.slug.trim() : existing.slug;
  if (nextSlug !== existing.slug) {
    const conflict = await db.program.findUnique({
      where: { slug: nextSlug },
      select: { id: true },
    });
    if (conflict) {
      throw new ConflictError(`A program with slug "${nextSlug}" already exists`);
    }
  }

  const nextStatus = input.status ?? existing.status;
  let nextPublishedAt = existing.publishedAt;
  if (nextStatus === 'PUBLISHED' && !existing.publishedAt) {
    nextPublishedAt = new Date();
  } else if (nextStatus === 'DRAFT') {
    nextPublishedAt = null;
  }

  const action =
    existing.status !== 'PUBLISHED' && nextStatus === 'PUBLISHED'
      ? 'PROGRAM_PUBLISHED'
      : existing.status === 'PUBLISHED' && nextStatus === 'DRAFT'
        ? 'PROGRAM_UNPUBLISHED'
        : 'PROGRAM_UPDATED';

  try {
    const updated = await db.$transaction(async (tx) => {
      const program = await tx.program.update({
        where: { id },
        data: {
          ...(input.title !== undefined ? { title: input.title } : {}),
          ...(input.slug !== undefined ? { slug: nextSlug } : {}),
          ...(input.ageGroup !== undefined ? { ageGroup: input.ageGroup } : {}),
          ...(input.summary !== undefined ? { summary: input.summary } : {}),
          ...(input.bodyMarkdown !== undefined ? { bodyMarkdown: input.bodyMarkdown } : {}),
          ...(input.duration !== undefined ? { duration: input.duration || null } : {}),
          ...(input.format !== undefined ? { format: input.format || null } : {}),
          ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl ?? null } : {}),
          ...(input.imageAlt !== undefined ? { imageAlt: input.imageAlt || null } : {}),
          ...(input.metadata !== undefined
            ? { metadata: input.metadata as unknown as Prisma.InputJsonValue }
            : {}),
          ...(input.status !== undefined ? { status: nextStatus, publishedAt: nextPublishedAt } : {}),
          ...(input.isFeatured !== undefined ? { isFeatured: input.isFeatured } : {}),
          ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          actorEmail: actor.email,
          actorRole: actor.role,
          action,
          entityType: 'Program',
          entityId: program.id,
          summary:
            action === 'PROGRAM_PUBLISHED'
              ? `Published program: ${program.title}`
              : action === 'PROGRAM_UNPUBLISHED'
                ? `Reverted program to draft: ${program.title}`
                : `Updated program: ${program.title}`,
          metadata: { slug: program.slug, status: program.status },
        },
      });

      return program;
    });

    return mapProgram(updated);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new ConflictError(`A program with slug "${nextSlug}" already exists`);
    }
    throw error;
  }
}

export async function deleteAdminProgram(
  id: string,
  actor: StaffSessionUser,
  db: PrismaClient = prisma,
): Promise<{ slug: string }> {
  const existing = await db.program.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('Program not found');
  }

  await db.$transaction(async (tx) => {
    await tx.program.delete({ where: { id } });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'PROGRAM_DELETED',
        entityType: 'Program',
        entityId: id,
        summary: `Deleted program: ${existing.title}`,
        metadata: { slug: existing.slug },
      },
    });
  });

  return { slug: existing.slug };
}
