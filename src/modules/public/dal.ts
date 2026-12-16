import 'server-only';
import { cache } from 'react';
import type { NewsType, PrismaClient, SectionKey } from '@prisma/client';
import { parseProgramMetadata, type ProgramMetadata } from '@/modules/programs/metadata';
import { DEFAULT_FAQ_ITEMS, parseFaqItems, type FaqItem } from '@/modules/settings/faq-config';
import { DEFAULT_HERO_CONFIG, parseHeroConfig, type HeroConfig } from '@/modules/settings/hero-config';
import { CACHE_TAGS, cachedQuery } from '@/server/cache/tags';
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
  heroConfig?: HeroConfig;
  aboutHeading: string;
  aboutBody: string;
  admissionsCtaLabel: string;
  admissionsCtaUrl: string;
  faqItems?: FaqItem[];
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
  metadata?: ProgramMetadata;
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
  heroConfig: DEFAULT_HERO_CONFIG,
  aboutHeading: 'Why Beyond AI University?',
  aboutBody:
    'We help young learners build foundational computing intuition, engineering craft, and ethical judgment.',
  admissionsCtaLabel: 'Explore Learning Tracks',
  admissionsCtaUrl: '#programs',
  faqItems: DEFAULT_FAQ_ITEMS,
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
  heroConfig: true,
  aboutHeading: true,
  aboutBody: true,
  admissionsCtaLabel: true,
  admissionsCtaUrl: true,
  faqItems: true,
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
  metadata: true,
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

async function fetchPublicSiteSettings(db: PrismaClient): Promise<PublicSiteSettingsDTO> {
  const row = await db.siteSettings.findUnique({
    where: { id: 'default' },
    select: SITE_SETTINGS_SELECT,
  });
  if (!row) {
    return DEFAULT_PUBLIC_SETTINGS;
  }
  return {
    ...row,
    heroConfig: parseHeroConfig(row.heroConfig),
    faqItems: parseFaqItems(row.faqItems),
  };
}

const getCachedPublicSiteSettings = cache(() =>
  cachedQuery(['public:site-settings'], [CACHE_TAGS.SETTINGS], () =>
    fetchPublicSiteSettings(prisma),
  ),
);

export async function getPublicSiteSettings(
  db: PrismaClient = prisma,
): Promise<PublicSiteSettingsDTO> {
  if (db === prisma) {
    return getCachedPublicSiteSettings();
  }
  return fetchPublicSiteSettings(db);
}

async function fetchVisibleSections(db: PrismaClient): Promise<PublicLandingSectionDTO[]> {
  return db.landingSection.findMany({
    where: { isVisible: true },
    orderBy: { sortOrder: 'asc' },
    select: {
      key: true,
      label: true,
      heading: true,
      subtitle: true,
      sortOrder: true,
    },
  });
}

async function fetchVisibleStats(db: PrismaClient): Promise<PublicCampusStatDTO[]> {
  return db.campusStat.findMany({
    where: { isVisible: true },
    orderBy: { sortOrder: 'asc' },
    select: {
      id: true,
      value: true,
      label: true,
      description: true,
      sortOrder: true,
    },
  });
}

async function fetchPublishedPrograms(db: PrismaClient): Promise<PublicProgramDTO[]> {
  const rows = await db.program.findMany({
    where: { status: 'PUBLISHED' },
    orderBy: [{ sortOrder: 'asc' }, { publishedAt: 'desc' }],
    select: PROGRAM_PUBLIC_SELECT,
  });
  return rows.map((p) => ({
    ...p,
    metadata: parseProgramMetadata(p.metadata),
    publishedAt: p.publishedAt ? p.publishedAt.toISOString() : null,
    updatedAt: p.updatedAt.toISOString(),
  }));
}

async function fetchPublishedNews(db: PrismaClient): Promise<PublicNewsDTO[]> {
  const rows = await db.newsItem.findMany({
    where: { status: 'PUBLISHED' },
    orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
    select: NEWS_PUBLIC_SELECT,
  });
  return rows.map((n) => ({
    ...n,
    eventDate: n.eventDate ? n.eventDate.toISOString() : null,
    publishedAt: n.publishedAt ? n.publishedAt.toISOString() : null,
    updatedAt: n.updatedAt.toISOString(),
  }));
}

const getCachedVisibleSections = cache(() =>
  cachedQuery(['public:sections'], [CACHE_TAGS.SECTIONS], () => fetchVisibleSections(prisma)),
);
const getCachedVisibleStats = cache(() =>
  cachedQuery(['public:stats'], [CACHE_TAGS.STATS], () => fetchVisibleStats(prisma)),
);
const getCachedPublishedPrograms = cache(() =>
  cachedQuery(['public:programs'], [CACHE_TAGS.PROGRAMS], () => fetchPublishedPrograms(prisma)),
);
const getCachedPublishedNews = cache(() =>
  cachedQuery(['public:news'], [CACHE_TAGS.NEWS], () => fetchPublishedNews(prisma)),
);

async function fetchPublishedLandingData(db: PrismaClient): Promise<PublicLandingDataDTO> {
  if (db === prisma) {
    const [settings, sections, stats, programs, news] = await Promise.all([
      getCachedPublicSiteSettings(),
      getCachedVisibleSections(),
      getCachedVisibleStats(),
      getCachedPublishedPrograms(),
      getCachedPublishedNews(),
    ]);
    return { settings, sections, stats, programs, news };
  }

  const [settings, sections, stats, programs, news] = await Promise.all([
    fetchPublicSiteSettings(db),
    fetchVisibleSections(db),
    fetchVisibleStats(db),
    fetchPublishedPrograms(db),
    fetchPublishedNews(db),
  ]);
  return { settings, sections, stats, programs, news };
}

const getCachedPublishedLandingData = cache(() => fetchPublishedLandingData(prisma));

/**
 * Fetches strictly published and visible public landing data using explicit DTO projections.
 * Never returns DRAFT records, hidden sections/stats, staff users, or internal audit logs.
 */
export async function getPublishedLandingData(
  db: PrismaClient = prisma,
): Promise<PublicLandingDataDTO> {
  if (db === prisma) {
    return getCachedPublishedLandingData();
  }
  return fetchPublishedLandingData(db);
}

async function fetchPublishedProgramBySlug(
  slug: string,
  db: PrismaClient,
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
    metadata: parseProgramMetadata(row.metadata),
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    updatedAt: row.updatedAt.toISOString(),
  };
}

const getCachedPublishedProgramBySlug = cache((slug: string) =>
  cachedQuery(['public:program', slug], [CACHE_TAGS.PROGRAMS], () =>
    fetchPublishedProgramBySlug(slug, prisma),
  ),
);

/**
 * Returns a single PUBLISHED program by slug, or null for missing/DRAFT records.
 */
export async function getPublishedProgramBySlug(
  slug: string,
  db: PrismaClient = prisma,
): Promise<PublicProgramDTO | null> {
  if (db === prisma) {
    return getCachedPublishedProgramBySlug(slug);
  }
  return fetchPublishedProgramBySlug(slug, db);
}

async function fetchPublishedNewsBySlug(
  slug: string,
  db: PrismaClient,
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

const getCachedPublishedNewsBySlug = cache((slug: string) =>
  cachedQuery(['public:news-item', slug], [CACHE_TAGS.NEWS], () =>
    fetchPublishedNewsBySlug(slug, prisma),
  ),
);

/**
 * Returns a single PUBLISHED news/event item by slug, or null for missing/DRAFT records.
 */
export async function getPublishedNewsBySlug(
  slug: string,
  db: PrismaClient = prisma,
): Promise<PublicNewsDTO | null> {
  if (db === prisma) {
    return getCachedPublishedNewsBySlug(slug);
  }
  return fetchPublishedNewsBySlug(slug, db);
}

async function fetchRelatedPublicItems(
  excludeSlug: string,
  db: PrismaClient,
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

/**
 * Fetches up to two published related items for detail view cross-navigation.
 */
export async function getRelatedPublicItems(
  excludeSlug: string,
  db: PrismaClient = prisma,
): Promise<RelatedPublicItemDTO[]> {
  if (db === prisma) {
    return cachedQuery(
      ['public:related', excludeSlug],
      [CACHE_TAGS.PROGRAMS, CACHE_TAGS.NEWS],
      () => fetchRelatedPublicItems(excludeSlug, prisma),
    );
  }
  return fetchRelatedPublicItems(excludeSlug, db);
}

async function fetchRelatedPublishedPrograms(
  excludeSlug: string,
  limit: number,
  db: PrismaClient,
): Promise<PublicProgramDTO[]> {
  const rows = await db.program.findMany({
    where: { status: 'PUBLISHED', slug: { not: excludeSlug } },
    orderBy: [{ sortOrder: 'asc' }, { publishedAt: 'desc' }],
    take: limit,
    select: PROGRAM_PUBLIC_SELECT,
  });

  return rows.map((p) => ({
    ...p,
    metadata: parseProgramMetadata(p.metadata),
    publishedAt: p.publishedAt ? p.publishedAt.toISOString() : null,
    updatedAt: p.updatedAt.toISOString(),
  }));
}

/**
 * Fetches up to three published sibling programs (with thumbnails and metadata)
 * for the Explore More Tracks showcase on program detail pages.
 */
export async function getRelatedPublishedPrograms(
  excludeSlug: string,
  limit = 3,
  db: PrismaClient = prisma,
): Promise<PublicProgramDTO[]> {
  if (db === prisma) {
    return cachedQuery(
      ['public:related-programs', excludeSlug, String(limit)],
      [CACHE_TAGS.PROGRAMS],
      () => fetchRelatedPublishedPrograms(excludeSlug, limit, prisma),
    );
  }
  return fetchRelatedPublishedPrograms(excludeSlug, limit, db);
}

async function fetchRelatedPublishedNews(
  excludeSlug: string,
  limit: number,
  db: PrismaClient,
): Promise<PublicNewsDTO[]> {
  const rows = await db.newsItem.findMany({
    where: { status: 'PUBLISHED', slug: { not: excludeSlug } },
    orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
    take: limit,
    select: NEWS_PUBLIC_SELECT,
  });

  return rows.map((n) => ({
    ...n,
    eventDate: n.eventDate ? n.eventDate.toISOString() : null,
    publishedAt: n.publishedAt ? n.publishedAt.toISOString() : null,
    updatedAt: n.updatedAt.toISOString(),
  }));
}

/**
 * Fetches up to three published sibling news/event items (with thumbnails and excerpts)
 * for the bottom Related Updates showcase on news detail pages.
 */
export async function getRelatedPublishedNews(
  excludeSlug: string,
  limit = 3,
  db: PrismaClient = prisma,
): Promise<PublicNewsDTO[]> {
  if (db === prisma) {
    return cachedQuery(
      ['public:related-news', excludeSlug, String(limit)],
      [CACHE_TAGS.NEWS],
      () => fetchRelatedPublishedNews(excludeSlug, limit, prisma),
    );
  }
  return fetchRelatedPublishedNews(excludeSlug, limit, db);
}
