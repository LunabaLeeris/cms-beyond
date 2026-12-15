import 'server-only';
import type { PrismaClient, Role, SectionKey } from '@prisma/client';
import { CACHE_TAGS, cachedQuery } from '@/server/cache/tags';
import { prisma } from '@/server/db/prisma';

export interface DashboardAuditItemDTO {
  id: string;
  action: string;
  summary: string;
  actorEmail: string | null;
  actorRole: Role | null;
  createdAt: string;
}

export interface DashboardSectionStatusDTO {
  key: SectionKey;
  label: string;
  isVisible: boolean;
  sortOrder: number;
}

export interface DashboardContentKpisDTO {
  publishedPrograms: number;
  draftPrograms: number;
  publishedNews: number;
  draftNews: number;
}

export interface DashboardMediaStatsDTO {
  mediaAssets: number;
  mediaBytes: number;
}

export interface AdminDashboardDataDTO {
  kpis: {
    publishedPrograms: number;
    draftPrograms: number;
    publishedNews: number;
    draftNews: number;
    visibleSections: number;
    totalSections: number;
    mediaAssets: number;
    mediaBytes: number;
  };
  recentAudit: DashboardAuditItemDTO[];
  sections: DashboardSectionStatusDTO[];
}

async function fetchDashboardContentKpis(db: PrismaClient): Promise<DashboardContentKpisDTO> {
  const [programCounts, newsCounts] = await Promise.all([
    db.program.groupBy({
      by: ['status'],
      _count: { _all: true },
    }),
    db.newsItem.groupBy({
      by: ['status'],
      _count: { _all: true },
    }),
  ]);

  return {
    publishedPrograms: programCounts.find((r) => r.status === 'PUBLISHED')?._count._all ?? 0,
    draftPrograms: programCounts.find((r) => r.status === 'DRAFT')?._count._all ?? 0,
    publishedNews: newsCounts.find((r) => r.status === 'PUBLISHED')?._count._all ?? 0,
    draftNews: newsCounts.find((r) => r.status === 'DRAFT')?._count._all ?? 0,
  };
}

async function fetchDashboardSections(db: PrismaClient): Promise<DashboardSectionStatusDTO[]> {
  return db.landingSection.findMany({
    orderBy: { sortOrder: 'asc' },
    select: {
      key: true,
      label: true,
      isVisible: true,
      sortOrder: true,
    },
  });
}

async function fetchDashboardMediaStats(db: PrismaClient): Promise<DashboardMediaStatsDTO> {
  const mediaAgg = await db.mediaAsset.aggregate({
    _count: { id: true },
    _sum: { sizeBytes: true },
  });
  return {
    mediaAssets: mediaAgg._count.id,
    mediaBytes: mediaAgg._sum.sizeBytes ?? 0,
  };
}

async function fetchDashboardRecentAudit(db: PrismaClient): Promise<DashboardAuditItemDTO[]> {
  const auditRows = await db.auditLog.findMany({
    orderBy: { createdAt: 'desc' },
    take: 6,
    select: {
      id: true,
      action: true,
      summary: true,
      actorEmail: true,
      actorRole: true,
      createdAt: true,
    },
  });
  return auditRows.map((row) => ({
    ...row,
    createdAt: row.createdAt.toISOString(),
  }));
}

export function getCachedDashboardContentKpis(): Promise<DashboardContentKpisDTO> {
  return cachedQuery(
    ['admin:dashboard:content-kpis'],
    [CACHE_TAGS.PROGRAMS, CACHE_TAGS.NEWS],
    () => fetchDashboardContentKpis(prisma),
  );
}

export function getCachedDashboardSections(): Promise<DashboardSectionStatusDTO[]> {
  return cachedQuery(['admin:dashboard:sections'], [CACHE_TAGS.SECTIONS], () =>
    fetchDashboardSections(prisma),
  );
}

export function getCachedDashboardMediaStats(): Promise<DashboardMediaStatsDTO> {
  return cachedQuery(['admin:dashboard:media-stats'], [CACHE_TAGS.MEDIA], () =>
    fetchDashboardMediaStats(prisma),
  );
}

export function getCachedDashboardRecentAudit(): Promise<DashboardAuditItemDTO[]> {
  return cachedQuery(['admin:dashboard:recent-audit'], [CACHE_TAGS.AUDIT], () =>
    fetchDashboardRecentAudit(prisma),
  );
}

export async function getAdminDashboardData(
  db: PrismaClient = prisma,
): Promise<AdminDashboardDataDTO> {
  const [contentKpis, sections, mediaStats, recentAudit] =
    db === prisma
      ? await Promise.all([
          getCachedDashboardContentKpis(),
          getCachedDashboardSections(),
          getCachedDashboardMediaStats(),
          getCachedDashboardRecentAudit(),
        ])
      : await Promise.all([
          fetchDashboardContentKpis(db),
          fetchDashboardSections(db),
          fetchDashboardMediaStats(db),
          fetchDashboardRecentAudit(db),
        ]);

  const visibleSections = sections.filter((s) => s.isVisible).length;

  return {
    kpis: {
      ...contentKpis,
      visibleSections,
      totalSections: sections.length,
      ...mediaStats,
    },
    recentAudit,
    sections,
  };
}
