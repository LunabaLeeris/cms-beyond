import 'server-only';
import type { PrismaClient, Role, SectionKey } from '@prisma/client';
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

export async function getAdminDashboardData(
  db: PrismaClient = prisma,
): Promise<AdminDashboardDataDTO> {
  const [
    publishedPrograms,
    draftPrograms,
    publishedNews,
    draftNews,
    sections,
    mediaAgg,
    auditRows,
  ] = await Promise.all([
    db.program.count({ where: { status: 'PUBLISHED' } }),
    db.program.count({ where: { status: 'DRAFT' } }),
    db.newsItem.count({ where: { status: 'PUBLISHED' } }),
    db.newsItem.count({ where: { status: 'DRAFT' } }),
    db.landingSection.findMany({
      orderBy: { sortOrder: 'asc' },
      select: {
        key: true,
        label: true,
        isVisible: true,
        sortOrder: true,
      },
    }),
    db.mediaAsset.aggregate({
      _count: { id: true },
      _sum: { sizeBytes: true },
    }),
    db.auditLog.findMany({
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
    }),
  ]);

  const visibleSections = sections.filter((s) => s.isVisible).length;

  return {
    kpis: {
      publishedPrograms,
      draftPrograms,
      publishedNews,
      draftNews,
      visibleSections,
      totalSections: sections.length,
      mediaAssets: mediaAgg._count.id,
      mediaBytes: mediaAgg._sum.sizeBytes ?? 0,
    },
    recentAudit: auditRows.map((row) => ({
      ...row,
      createdAt: row.createdAt.toISOString(),
    })),
    sections,
  };
}
