import 'server-only';
import type { NewsType, PrismaClient, SectionKey } from '@prisma/client';
import { prisma } from '@/server/db/prisma';

export interface PublicSiteSettingsDTO {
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
  aboutHeading: string;
  aboutBody: string;
  admissionsCtaLabel: string;
  admissionsCtaUrl: string;
  footerNote: string | null;
}

export interface PublicLandingSectionDTO {
  key: SectionKey;
  label: string;
  heading: string | null;
  subtitle: string | null;
  sortOrder: number;
}

export interface PublicCampusStatDTO {
  id: string;
  value: string;
  label: string;
  description: string | null;
  sortOrder: number;
}

export interface PublicProgramDTO {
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
  isFeatured: boolean;
  sortOrder: number;
  publishedAt: string | null;
  updatedAt: string;
}

export interface PublicNewsDTO {
  id: string;
  slug: string;
  title: string;
  type: NewsType;
  excerpt: string;
  bodyMarkdown: string;
  imageUrl: string | null;
  imageAlt: string | null;
  eventDate: string | null;
  eventLocation: string | null;
  isFeatured: boolean;
  publishedAt: string | null;
  updatedAt: string;
}

export interface PublicLandingDataDTO {
  settings: PublicSiteSettingsDTO;
  sections: PublicLandingSectionDTO[];
  stats: PublicCampusStatDTO[];
  programs: PublicProgramDTO[];
  news: PublicNewsDTO[];
}

export interface RelatedPublicItemDTO {
  href: string;
  meta: string;
  title: string;
}

const DEFAULT_PUBLIC_SETTINGS: PublicSiteSettingsDTO = {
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
  heroSubheadline:
    'Hands-on pathways in critical computing, robotics, ethical AI, and cybersecurity for young learners.',
  heroPrimaryCtaLabel: 'Explore Programs',
  heroPrimaryCtaUrl: '#programs',
  heroSecondaryCtaLabel: null,
  heroSecondaryCtaUrl: null,
  heroImageUrl: null,
  heroImageAlt: 'Beyond AI University Campus',
  aboutHeading: 'Why Beyond AI University?',
  aboutBody:
    'We help young learners build foundational computing intuition, engineering craft, and ethical judgment.',
  admissionsCtaLabel: 'Explore Learning Tracks',
  admissionsCtaUrl: '#programs',
  footerNote: '© Beyond AI University. All rights reserved.',
};

const SITE_SETTINGS_SELECT = {
  schoolName: true,
  tagline: true,
  contactEmail: true,
  contactPhone: true,
  campusAddress: true,
  announcementEnabled: true,
  announcementText: true,
  announcementLinkLabel: true,
  announcementLinkUrl: true,
  heroEyebrow: true,
  heroHeadline: true,
  heroSubheadline: true,
  heroPrimaryCtaLabel: true,
  heroPrimaryCtaUrl: true,
  heroSecondaryCtaLabel: true,
  heroSecondaryCtaUrl: true,
  heroImageUrl: true,
  heroImageAlt: true,
  aboutHeading: true,
  aboutBody: true,
  admissionsCtaLabel: true,
  admissionsCtaUrl: true,
  footerNote: true,
} as const;

const PROGRAM_PUBLIC_SELECT = {
  id: true,
  slug: true,
  title: true,
  ageGroup: true,
  summary: true,
  bodyMarkdown: true,
  duration: true,
  format: true,
  imageUrl: true,
  imageAlt: true,
  isFeatured: true,
  sortOrder: true,
  publishedAt: true,
  updatedAt: true,
} as const;

const NEWS_PUBLIC_SELECT = {
  id: true,
  slug: true,
  title: true,
  type: true,
  excerpt: true,
  bodyMarkdown: true,
  imageUrl: true,
  imageAlt: true,
  eventDate: true,
  eventLocation: true,
  isFeatured: true,
  publishedAt: true,
  updatedAt: true,
} as const;

export async function getPublicSiteSettings(
  db: PrismaClient = prisma,
): Promise<PublicSiteSettingsDTO> {
  const row = await db.siteSettings.findUnique({
    where: { id: 'default' },
    select: SITE_SETTINGS_SELECT,
  });
  return row ?? DEFAULT_PUBLIC_SETTINGS;
}

/**
 * Fetches strictly published and visible public landing data using explicit DTO projections.
 * Never returns DRAFT records, hidden sections/stats, staff users, or internal audit logs.
 */
export async function getPublishedLandingData(
  db: PrismaClient = prisma,
): Promise<PublicLandingDataDTO> {
  const [settingsRow, sections, stats, programRows, newsRows] = await Promise.all([
    db.siteSettings.findUnique({
      where: { id: 'default' },
      select: SITE_SETTINGS_SELECT,
    }),
    db.landingSection.findMany({
      where: { isVisible: true },
      orderBy: { sortOrder: 'asc' },
      select: {
        key: true,
        label: true,
        heading: true,
        subtitle: true,
        sortOrder: true,
      },
    }),
    db.campusStat.findMany({
      where: { isVisible: true },
      orderBy: { sortOrder: 'asc' },
      select: {
        id: true,
        value: true,
        label: true,
        description: true,
        sortOrder: true,
      },
    }),
    db.program.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: [{ sortOrder: 'asc' }, { publishedAt: 'desc' }],
      select: PROGRAM_PUBLIC_SELECT,
    }),
    db.newsItem.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
      select: NEWS_PUBLIC_SELECT,
    }),
  ]);

  return {
    settings: settingsRow ?? DEFAULT_PUBLIC_SETTINGS,
    sections,
    stats,
    programs: programRows.map((p) => ({
      ...p,
      publishedAt: p.publishedAt ? p.publishedAt.toISOString() : null,
      updatedAt: p.updatedAt.toISOString(),
    })),
    news: newsRows.map((n) => ({
      ...n,
      eventDate: n.eventDate ? n.eventDate.toISOString() : null,
      publishedAt: n.publishedAt ? n.publishedAt.toISOString() : null,
      updatedAt: n.updatedAt.toISOString(),
    })),
  };
}

/**
 * Returns a single PUBLISHED program by slug, or null for missing/DRAFT records.
 */
export async function getPublishedProgramBySlug(
  slug: string,
  db: PrismaClient = prisma,
): Promise<PublicProgramDTO | null> {
  const row = await db.program.findFirst({
    where: {
      slug,
      status: 'PUBLISHED',
    },
    select: PROGRAM_PUBLIC_SELECT,
  });

  if (!row) return null;

  return {
    ...row,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    updatedAt: row.updatedAt.toISOString(),
  };
}

/**
 * Returns a single PUBLISHED news/event item by slug, or null for missing/DRAFT records.
 */
export async function getPublishedNewsBySlug(
  slug: string,
  db: PrismaClient = prisma,
): Promise<PublicNewsDTO | null> {
  const row = await db.newsItem.findFirst({
    where: {
      slug,
      status: 'PUBLISHED',
    },
    select: NEWS_PUBLIC_SELECT,
  });

  if (!row) return null;

  return {
    ...row,
    eventDate: row.eventDate ? row.eventDate.toISOString() : null,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    updatedAt: row.updatedAt.toISOString(),
  };
}

/**
 * Fetches up to two published related items for detail view cross-navigation.
 */
export async function getRelatedPublicItems(
  excludeSlug: string,
  db: PrismaClient = prisma,
): Promise<RelatedPublicItemDTO[]> {
  const [programs, news] = await Promise.all([
    db.program.findMany({
      where: { status: 'PUBLISHED', slug: { not: excludeSlug } },
      orderBy: { sortOrder: 'asc' },
      take: 2,
      select: { slug: true, title: true, ageGroup: true },
    }),
    db.newsItem.findMany({
      where: { status: 'PUBLISHED', slug: { not: excludeSlug } },
      orderBy: { publishedAt: 'desc' },
      take: 2,
      select: { slug: true, title: true, type: true },
    }),
  ]);

  const items: RelatedPublicItemDTO[] = [];
  if (news[0]) {
    items.push({
      href: `/news/${news[0].slug}`,
      meta: news[0].type,
      title: news[0].title,
    });
  }
  if (programs[0]) {
    items.push({
      href: `/programs/${programs[0].slug}`,
      meta: programs[0].ageGroup,
      title: programs[0].title,
    });
  }
  if (items.length < 2 && programs[1]) {
    items.push({
      href: `/programs/${programs[1].slug}`,
      meta: programs[1].ageGroup,
      title: programs[1].title,
    });
  }
  return items.slice(0, 2);
}
