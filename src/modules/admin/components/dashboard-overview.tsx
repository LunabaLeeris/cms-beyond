import Link from 'next/link';
import { ArrowRight, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { AdminDashboardDataDTO } from '@/modules/admin/dal';
import type { StaffSessionUser } from '@/server/auth/guard';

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

function formatAuditTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

function isAlertAction(action: string): boolean {
  return action.includes('FAILED') || action.includes('RATE_LIMITED') || action.includes('DELETED');
}

export function DashboardOverview({ data, user }: DashboardOverviewProps) {
  const { kpis, recentAudit, sections } = data;
  const isAdmin = user.role === 'ADMIN';

  return (
    <div className="flex flex-col gap-6">
      {/* 4 KPI Cards */}
      <section aria-label="Content KPIs" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex flex-col gap-1.5 rounded-xl border border-zinc-300 bg-white px-5 py-4">
          <span className="text-xs font-semibold text-zinc-500">Published Programs</span>
          <span className="text-[28px] font-bold leading-10 text-zinc-900">
            {kpis.publishedPrograms}
          </span>
          <span className="text-xs text-zinc-500">
            {kpis.draftPrograms} {kpis.draftPrograms === 1 ? 'Draft' : 'Drafts'} pending
          </span>
        </div>

        <div className="flex flex-col gap-1.5 rounded-xl border border-zinc-300 bg-white px-5 py-4">
          <span className="text-xs font-semibold text-zinc-500">News &amp; Events</span>
          <span className="text-[28px] font-bold leading-10 text-zinc-900">
            {kpis.publishedNews}
          </span>
          <span className="text-xs text-zinc-500">
            {kpis.draftNews} {kpis.draftNews === 1 ? 'Draft' : 'Drafts'} pending
          </span>
        </div>

        <div className="flex flex-col gap-1.5 rounded-xl border border-zinc-300 bg-white px-5 py-4">
          <span className="text-xs font-semibold text-zinc-500">Active Sections</span>
          <span className="text-[28px] font-bold leading-10 text-zinc-900">
            {kpis.visibleSections} / {kpis.totalSections}
          </span>
          <span className="text-xs text-zinc-500">Visible on /</span>
        </div>

        <div className="flex flex-col gap-1.5 rounded-xl border border-zinc-300 bg-white px-5 py-4">
          <span className="text-xs font-semibold text-zinc-500">Media Assets</span>
          <span className="text-[28px] font-bold leading-10 text-zinc-900">
            {kpis.mediaAssets}
          </span>
          <span className="text-xs text-zinc-500">{formatStorageSize(kpis.mediaBytes)}</span>
        </div>
      </section>

      {/* Quick Actions Strip */}
      <section
        aria-label="Quick Actions"
        className="flex flex-col gap-3 rounded-xl border border-zinc-300 bg-zinc-100 p-5"
      >
        <h2 className="text-sm font-bold text-zinc-900">Quick Actions</h2>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/admin/programs"
            className="inline-flex h-10 items-center gap-1.5 rounded-md bg-zinc-900 px-4 text-sm font-semibold text-white hover:bg-zinc-800"
          >
            <Plus className="h-4 w-4" />
            New Program
          </Link>
          <Link
            href="/admin/news"
            className="inline-flex h-10 items-center gap-1.5 rounded-md border border-zinc-500 bg-white px-4 text-sm font-semibold text-zinc-900 hover:bg-zinc-50"
          >
            <Plus className="h-4 w-4" />
            New Post
          </Link>
          <Link
            href="/admin/settings"
            className="inline-flex h-10 items-center rounded-md border border-zinc-500 bg-white px-4 text-sm font-semibold text-zinc-900 hover:bg-zinc-50"
          >
            Edit Hero &amp; Banner
          </Link>
          <Link
            href="/admin/sections"
            className="inline-flex h-10 items-center rounded-md border border-zinc-500 bg-white px-4 text-sm font-semibold text-zinc-900 hover:bg-zinc-50"
          >
            Manage Sections
          </Link>
          <Link
            href="/admin/media"
            className="inline-flex h-10 items-center rounded-md border border-zinc-500 bg-white px-4 text-sm font-semibold text-zinc-900 hover:bg-zinc-50"
          >
            Upload Image
          </Link>
        </div>
      </section>

      {/* Bottom Split: Recent Activity + Landing Sections Summary */}
      <div className="grid items-start gap-5 xl:grid-cols-[1fr_340px]">
        {/* Recent Audit Activity */}
        <section
          aria-label="Recent Activity"
          className="flex flex-col gap-3.5 rounded-xl border border-zinc-300 bg-white p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-bold text-zinc-900">Recent Activity (Audit Log)</h2>
            {isAdmin ? (
              <Link
                href="/admin/audit"
                className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-900 hover:text-zinc-600"
              >
                View All
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : null}
          </div>

          {recentAudit.length === 0 ? (
            <p className="py-6 text-center text-sm text-zinc-500">No activity recorded yet.</p>
          ) : (
            <ul className="divide-y divide-zinc-200">
              {recentAudit.map((entry) => {
                const actorLabel = [
                  entry.actorEmail ?? 'System',
                  entry.actorRole ? `(${entry.actorRole})` : null,
                ]
                  .filter(Boolean)
                  .join(' ');

                return (
                  <li key={entry.id} className="flex items-start gap-3 py-3 first:pt-1 last:pb-0">
                    <Badge
                      variant={isAlertAction(entry.action) ? 'default' : 'outline'}
                      className="mt-0.5 shrink-0 border-zinc-500 text-[11px]"
                    >
                      {entry.action}
                    </Badge>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium text-zinc-900">{entry.summary}</p>
                      <p className="mt-0.5 text-[11px] text-zinc-500">
                        {actorLabel} • {formatAuditTime(entry.createdAt)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Live Landing Sections Status */}
        <section
          aria-label="Landing Page Sections"
          className="flex flex-col gap-3.5 rounded-xl border border-zinc-300 bg-white p-5"
        >
          <h2 className="text-[15px] font-bold text-zinc-900">Landing Page Sections</h2>

          <ul className="divide-y divide-zinc-200">
            {sections.map((section, idx) => (
              <li
                key={section.key}
                className="flex items-center justify-between gap-3 py-2.5 first:pt-0"
              >
                <span className="text-[13px] font-medium text-zinc-900">
                  {idx + 1}. {section.label}
                </span>
                <span
                  aria-label={section.isVisible ? 'Visible on landing page' : 'Hidden'}
                  className={
                    section.isVisible
                      ? 'inline-flex h-5 w-9 items-center justify-end rounded-full bg-zinc-900 p-0.5'
                      : 'inline-flex h-5 w-9 items-center justify-start rounded-full border border-zinc-400 bg-zinc-200 p-0.5'
                  }
                >
                  <span className="h-4 w-4 rounded-full bg-white" />
                </span>
              </li>
            ))}
          </ul>

          <Link
            href="/admin/sections"
            className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-md border border-zinc-500 bg-white px-4 text-sm font-semibold text-zinc-900 hover:bg-zinc-50"
          >
            Manage Sections
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </section>
      </div>
    </div>
  );
}
