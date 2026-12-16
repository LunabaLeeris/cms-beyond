import 'server-only';
import type { Prisma, PrismaClient } from '@prisma/client';
import { assertStaffRole, type StaffSessionUser } from '@/server/auth/guard';
import { prisma } from '@/server/db/prisma';
import { NotFoundError } from '@/server/http/errors';
import { DEFAULT_FAQ_ITEMS, parseFaqItems, type FaqItem } from './faq-config';
import { DEFAULT_HERO_CONFIG, parseHeroConfig, type HeroConfig } from './hero-config';
import type {
  CampusStatCreateInput,
  CampusStatsBatchInput,
  CampusStatUpdateInput,
  SiteSettingsUpdateInput,
} from './schema';

export interface AdminSiteSettingsDTO {
  id: string;
  schoolName: string;
  tagline: string;
  contactEmail: string;
  contactPhone: string | null;
  campusAddress: string | null;
  announcementEnabled: boolean;
  announcementText: string | null;
  announcementLinkLabel: string | null;
  announcementLinkUrl: string | null;
  heroEyebrow: string | null;
  heroHeadline: string;
  heroSubheadline: string;
  heroPrimaryCtaLabel: string;
  heroPrimaryCtaUrl: string;
  heroSecondaryCtaLabel: string | null;
  heroSecondaryCtaUrl: string | null;
  heroImageUrl: string | null;
  heroImageAlt: string | null;
  heroConfig?: HeroConfig;
  aboutHeading: string;
  aboutBody: string;
  admissionsCtaLabel: string;
  admissionsCtaUrl: string;
  faqItems?: FaqItem[];
  footerNote: string | null;
  updatedAt: string;
}

export interface AdminCampusStatDTO {
  id: string;
  value: string;
  label: string;
  description: string | null;
  isVisible: boolean;
  sortOrder: number;
  updatedAt: string;
}

const DEFAULT_SETTINGS_CREATE = {
  id: 'default',
  schoolName: 'Beyond AI University',
  tagline: 'Preparing Kids to Thrive in a Tech World Beyond AI',
  contactEmail: 'admissions@beyondai.edu',
  contactPhone: null,
  campusAddress: null,
  announcementEnabled: false,
  announcementText: null,
  announcementLinkLabel: null,
  announcementLinkUrl: null,
  heroEyebrow: 'Youth Tech Academy • Ages 8–18',
  heroHeadline: 'Preparing Kids to Thrive in a Tech World Beyond AI',
  heroSubheadline: 'Hands-on computing, robotics, and ethical tech for young learners.',
  heroPrimaryCtaLabel: 'Explore Programs',
  heroPrimaryCtaUrl: '#programs',
  heroSecondaryCtaLabel: null,
  heroSecondaryCtaUrl: null,
  heroImageUrl: null,
  heroImageAlt: null,
  heroConfig: DEFAULT_HERO_CONFIG as unknown as Prisma.InputJsonValue,
  aboutHeading: 'Why Beyond AI University?',
  aboutBody: 'Teaching foundational computing and engineering craft for ages 8-18.',
  admissionsCtaLabel: 'Explore Learning Tracks',
  admissionsCtaUrl: '#programs',
  faqItems: DEFAULT_FAQ_ITEMS as unknown as Prisma.InputJsonValue,
  footerNote: '© Beyond AI University. All rights reserved.',
};

export async function getAdminSettings(
  actor: StaffSessionUser,
  db: PrismaClient = prisma,
): Promise<AdminSiteSettingsDTO> {
  assertStaffRole(actor, 'ADMIN');

  const row =
    (await db.siteSettings.findUnique({ where: { id: 'default' } })) ??
    (await db.siteSettings.create({ data: DEFAULT_SETTINGS_CREATE }));

  return {
    ...row,
    heroConfig: parseHeroConfig(row.heroConfig),
    faqItems: parseFaqItems(row.faqItems),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function updateAdminSettings(
  input: SiteSettingsUpdateInput,
  actor: StaffSessionUser,
  db: PrismaClient = prisma,
): Promise<AdminSiteSettingsDTO> {
  assertStaffRole(actor, 'ADMIN');

  const data = {
    schoolName: input.schoolName,
    tagline: input.tagline,
    contactEmail: input.contactEmail,
    contactPhone: input.contactPhone || null,
    campusAddress: input.campusAddress || null,
    announcementEnabled: input.announcementEnabled,
    announcementText: input.announcementText || null,
    announcementLinkLabel: input.announcementLinkLabel || null,
    announcementLinkUrl: input.announcementLinkUrl ?? null,
    heroEyebrow: input.heroEyebrow || null,
    heroHeadline: input.heroHeadline,
    heroSubheadline: input.heroSubheadline,
    heroPrimaryCtaLabel: input.heroPrimaryCtaLabel,
    heroPrimaryCtaUrl: input.heroPrimaryCtaUrl,
    heroSecondaryCtaLabel: input.heroSecondaryCtaLabel || null,
    heroSecondaryCtaUrl: input.heroSecondaryCtaUrl ?? null,
    heroImageUrl: input.heroImageUrl ?? null,
    heroImageAlt: input.heroImageAlt || null,
    ...(input.heroConfig !== undefined
      ? { heroConfig: input.heroConfig as unknown as Prisma.InputJsonValue }
      : {}),
    aboutHeading: input.aboutHeading,
    aboutBody: input.aboutBody,
    admissionsCtaLabel: input.admissionsCtaLabel,
    admissionsCtaUrl: input.admissionsCtaUrl,
    ...(input.faqItems !== undefined
      ? { faqItems: input.faqItems as unknown as Prisma.InputJsonValue }
      : {}),
    footerNote: input.footerNote || null,
  };

  const updated = await db.$transaction(async (tx) => {
    const saved = await tx.siteSettings.upsert({
      where: { id: 'default' },
      update: data,
      create: { id: 'default', ...data },
    });

    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'SETTINGS_UPDATED',
        entityType: 'SiteSettings',
        entityId: 'default',
        summary: `Updated site branding, announcement bar, and hero settings for ${saved.schoolName}`,
        metadata: {
          schoolName: saved.schoolName,
          announcementEnabled: saved.announcementEnabled,
          heroHeadline: saved.heroHeadline,
        },
      },
    });

    return saved;
  });

  return {
    ...updated,
    heroConfig: parseHeroConfig(updated.heroConfig),
    faqItems: parseFaqItems(updated.faqItems),
    updatedAt: updated.updatedAt.toISOString(),
  };
}

export async function listAdminStats(
  actor: StaffSessionUser,
  db: PrismaClient = prisma,
): Promise<AdminCampusStatDTO[]> {
  assertStaffRole(actor, 'ADMIN');

  const rows = await db.campusStat.findMany({
    orderBy: { sortOrder: 'asc' },
  });

  return rows.map((row) => ({
    id: row.id,
    value: row.value,
    label: row.label,
    description: row.description,
    isVisible: row.isVisible,
    sortOrder: row.sortOrder,
    updatedAt: row.updatedAt.toISOString(),
  }));
}

export async function createAdminStat(
  input: CampusStatCreateInput,
  actor: StaffSessionUser,
  db: PrismaClient = prisma,
): Promise<AdminCampusStatDTO> {
  assertStaffRole(actor, 'ADMIN');

  const created = await db.$transaction(async (tx) => {
    const stat = await tx.campusStat.create({
      data: {
        value: input.value,
        label: input.label,
        description: input.description || null,
        isVisible: input.isVisible,
        sortOrder: input.sortOrder,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'STAT_CREATED',
        entityType: 'CampusStat',
        entityId: stat.id,
        summary: `Added campus stat "${stat.value} — ${stat.label}"`,
      },
    });

    return stat;
  });

  return {
    id: created.id,
    value: created.value,
    label: created.label,
    description: created.description,
    isVisible: created.isVisible,
    sortOrder: created.sortOrder,
    updatedAt: created.updatedAt.toISOString(),
  };
}

export async function updateAdminStat(
  id: string,
  input: CampusStatUpdateInput,
  actor: StaffSessionUser,
  db: PrismaClient = prisma,
): Promise<AdminCampusStatDTO> {
  assertStaffRole(actor, 'ADMIN');

  const existing = await db.campusStat.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('Campus stat not found');
  }

  const updated = await db.$transaction(async (tx) => {
    const stat = await tx.campusStat.update({
      where: { id },
      data: {
        ...(input.value !== undefined ? { value: input.value } : {}),
        ...(input.label !== undefined ? { label: input.label } : {}),
        ...(input.description !== undefined ? { description: input.description || null } : {}),
        ...(input.isVisible !== undefined ? { isVisible: input.isVisible } : {}),
        ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'STAT_UPDATED',
        entityType: 'CampusStat',
        entityId: stat.id,
        summary: `Updated campus stat "${stat.value} — ${stat.label}"`,
      },
    });

    return stat;
  });

  return {
    id: updated.id,
    value: updated.value,
    label: updated.label,
    description: updated.description,
    isVisible: updated.isVisible,
    sortOrder: updated.sortOrder,
    updatedAt: updated.updatedAt.toISOString(),
  };
}

export async function deleteAdminStat(
  id: string,
  actor: StaffSessionUser,
  db: PrismaClient = prisma,
): Promise<void> {
  assertStaffRole(actor, 'ADMIN');

  const existing = await db.campusStat.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('Campus stat not found');
  }

  await db.$transaction(async (tx) => {
    await tx.campusStat.delete({ where: { id } });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'STAT_DELETED',
        entityType: 'CampusStat',
        entityId: id,
        summary: `Deleted campus stat "${existing.value} — ${existing.label}"`,
      },
    });
  });
}

/**
 * Atomically synchronizes the full Campus Stats list (create, update, reorder, delete)
 * when an Administrator explicitly saves changes from the Settings screen.
 */
export async function replaceAdminStats(
  input: CampusStatsBatchInput,
  actor: StaffSessionUser,
  db: PrismaClient = prisma,
): Promise<AdminCampusStatDTO[]> {
  assertStaffRole(actor, 'ADMIN');

  const savedRows = await db.$transaction(async (tx) => {
    const existing = await tx.campusStat.findMany({ select: { id: true } });
    const existingIds = new Set(existing.map((e) => e.id));
    const incomingIds = new Set(
      input.stats.map((s) => s.id).filter((id): id is string => Boolean(id) && existingIds.has(id!)),
    );

    const toDelete = [...existingIds].filter((id) => !incomingIds.has(id));
    if (toDelete.length > 0) {
      await tx.campusStat.deleteMany({
        where: { id: { in: toDelete } },
      });
    }

    for (let idx = 0; idx < input.stats.length; idx++) {
      const item = input.stats[idx]!;
      if (item.id && existingIds.has(item.id)) {
        await tx.campusStat.update({
          where: { id: item.id },
          data: {
            value: item.value,
            label: item.label,
            description: item.description || null,
            isVisible: item.isVisible,
            sortOrder: idx,
          },
        });
      } else {
        await tx.campusStat.create({
          data: {
            value: item.value,
            label: item.label,
            description: item.description || null,
            isVisible: item.isVisible,
            sortOrder: idx,
          },
        });
      }
    }

    const ordered = await tx.campusStat.findMany({ orderBy: { sortOrder: 'asc' } });

    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'STATS_UPDATED',
        entityType: 'CampusStat',
        summary: `Updated campus stats (${ordered.filter((s) => s.isVisible).length}/${ordered.length} visible)`,
      },
    });

    return ordered;
  });

  return savedRows.map((row) => ({
    id: row.id,
    value: row.value,
    label: row.label,
    description: row.description,
    isVisible: row.isVisible,
    sortOrder: row.sortOrder,
    updatedAt: row.updatedAt.toISOString(),
  }));
}
