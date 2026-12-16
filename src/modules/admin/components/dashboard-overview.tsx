import type { AdminDashboardDataDTO } from '@/modules/admin/dal';
import type { StaffSessionUser } from '@/server/auth/guard';
import { CmsStatCard, RecentAuditPanel } from './cms-primitives';
import { DashboardSectionToggles } from './dashboard-section-toggles';

export interface DashboardOverviewProps {
  data: AdminDashboardDataDTO;
  user: StaffSessionUser;
}

function formatStorageSize(bytes: number): string {
  if (bytes <= 0) return '0 KB uploaded';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB uploaded`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB uploaded`;
}

export function DashboardOverview({ data, user }: DashboardOverviewProps) {
  const { kpis, recentAudit, sections } = data;
  const isAdmin = user.role === 'ADMIN';

  return (
    <div className="flex flex-col gap-6">
      {/* 4 Space & Signal KPI Cards */}
      <section aria-label="Content KPIs" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <CmsStatCard
          variant="featured"
          label="Published Programs"
          value={kpis.publishedPrograms}
          subtitle={`${kpis.draftPrograms} ${kpis.draftPrograms === 1 ? 'Draft' : 'Drafts'} pending`}
        />

        <CmsStatCard
          label="News & Events"
          value={kpis.publishedNews}
          subtitle={`${kpis.draftNews} ${kpis.draftNews === 1 ? 'Draft' : 'Drafts'} pending`}
        />

        <CmsStatCard
          label="Active Sections"
          value={`${kpis.visibleSections} / ${kpis.totalSections}`}
          subtitle="Visible on /"
        />

        <CmsStatCard
          label="Media Assets"
          value={kpis.mediaAssets}
          subtitle={formatStorageSize(kpis.mediaBytes)}
        />
      </section>

      {/* Bottom Split: Recent Audit Activity + Live Landing Sections */}
      <div className="grid items-start gap-5 xl:grid-cols-[1fr_340px]">
        <RecentAuditPanel entries={recentAudit} isAdmin={isAdmin} />
        <DashboardSectionToggles initialSections={sections} />
      </div>
    </div>
  );
}
