import 'server-only';
import type { PrismaClient, SectionKey } from '@prisma/client';
import type { StaffSessionUser } from '@/server/auth/guard';
import { prisma } from '@/server/db/prisma';
import { NotFoundError } from '@/server/http/errors';
import type { LandingSectionsUpdateInput } from './schema';

export interface AdminLandingSectionDTO {
  id: string;
  key: SectionKey;
  label: string;
  heading: string | null;
  subtitle: string | null;
  isVisible: boolean;
  sortOrder: number;
  updatedAt: string;
}

const ADMIN_SECTION_SELECT = {
  id: true,
  key: true,
  label: true,
  heading: true,
  subtitle: true,
  isVisible: true,
  sortOrder: true,
  updatedAt: true,
} as const;

export async function listAdminSections(
  db: PrismaClient = prisma,
): Promise<AdminLandingSectionDTO[]> {
  const rows = await db.landingSection.findMany({
    orderBy: { sortOrder: 'asc' },
    select: ADMIN_SECTION_SELECT,
  });

  return rows.map((row) => ({
    ...row,
    updatedAt: row.updatedAt.toISOString(),
  }));
}

/**
 * Atomically updates landing section ordering, visibility, and optional headings/subtitles,
 * and records an audit log entry inside the same database boundary.
 */
export async function updateLandingSections(
  input: LandingSectionsUpdateInput,
  actor: StaffSessionUser,
  db: PrismaClient = prisma,
): Promise<AdminLandingSectionDTO[]> {
  const existing = await db.landingSection.findMany({
    select: { key: true },
  });
  const existingKeys = new Set(existing.map((row) => row.key));

  for (const item of input.sections) {
    if (!existingKeys.has(item.key)) {
      throw new NotFoundError(`Landing section "${item.key}" does not exist`);
    }
  }

  const updatedRows = await db.$transaction(async (tx) => {
    for (const item of input.sections) {
      await tx.landingSection.update({
        where: { key: item.key },
        data: {
          isVisible: item.isVisible,
          sortOrder: item.sortOrder,
          ...(item.heading !== undefined ? { heading: item.heading || null } : {}),
          ...(item.subtitle !== undefined ? { subtitle: item.subtitle || null } : {}),
        },
      });
    }

    const ordered = await tx.landingSection.findMany({
      orderBy: { sortOrder: 'asc' },
      select: ADMIN_SECTION_SELECT,
    });

    const visibleCount = ordered.filter((s) => s.isVisible).length;

    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'SECTIONS_UPDATED',
        entityType: 'LandingSection',
        summary: `Updated landing page layout (${visibleCount}/${ordered.length} sections visible)`,
        metadata: {
          order: ordered.map((s) => ({
            key: s.key,
            isVisible: s.isVisible,
            sortOrder: s.sortOrder,
          })),
        },
      },
    });

    return ordered;
  });

  return updatedRows.map((row) => ({
    ...row,
    updatedAt: row.updatedAt.toISOString(),
  }));
}
