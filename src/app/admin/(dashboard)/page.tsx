import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { RecentAuditPanel } from '@/modules/admin/components/cms-primitives';
import { DashboardSectionToggles } from '@/modules/admin/components/dashboard-section-toggles';
import {
  getCachedDashboardContentKpis,
  getCachedDashboardMediaStats,
  getCachedDashboardRecentAudit,
  getCachedDashboardSections,
} from '@/modules/admin/dal';
import { AnalyticsDashboard } from '@/modules/analytics/components/analytics-dashboard';
import { getAnalyticsDashboardData } from '@/modules/analytics/dal';
import { getCurrentSession } from '@/server/auth/guard';

export const dynamic = 'force-dynamic';

function OverviewSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="h-28 rounded-2xl bg-slate-200/80" />
        <div className="h-28 rounded-2xl bg-slate-200/80" />
        <div className="h-28 rounded-2xl bg-slate-200/80" />
        <div className="h-28 rounded-2xl bg-slate-200/80" />
      </div>
      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <div className="h-80 rounded-2xl bg-slate-200/80" />
        <div className="h-80 rounded-2xl bg-slate-200/80" />
      </div>
    </div>
  );
}

async function UnifiedOverviewContent({ isAdmin }: { isAdmin: boolean }) {
  const [analyticsData, contentKpis, sections, mediaStats, recentAudit] = await Promise.all([
    getAnalyticsDashboardData('30d'),
    getCachedDashboardContentKpis(),
    getCachedDashboardSections(),
    getCachedDashboardMediaStats(),
    getCachedDashboardRecentAudit(),
  ]);

  const visibleSections = sections.filter((s) => s.isVisible).length;

  return (
    <AnalyticsDashboard
      initialData={analyticsData}
      contentSummary={{
        publishedPrograms: contentKpis.publishedPrograms,
        draftPrograms: contentKpis.draftPrograms,
        publishedNews: contentKpis.publishedNews,
        draftNews: contentKpis.draftNews,
        visibleSections,
        totalSections: sections.length,
        mediaAssets: mediaStats.mediaAssets,
        mediaBytes: mediaStats.mediaBytes,
      }}
      sectionsSlot={<DashboardSectionToggles initialSections={sections} />}
      auditSlot={<RecentAuditPanel entries={recentAudit} isAdmin={isAdmin} />}
    />
  );
}

export default async function AdminDashboardPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect('/admin/login');
  }

  return (
    <Suspense fallback={<OverviewSkeleton />}>
      <UnifiedOverviewContent isAdmin={session.user.role === 'ADMIN'} />
    </Suspense>
  );
}
