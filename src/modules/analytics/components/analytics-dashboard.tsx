'use client';

import * as React from 'react';
import { Download, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  CmsPanelCard,
  CmsSegmentedControl,
  CmsStatCard,
} from '@/modules/admin/components/cms-primitives';
import type { AnalyticsDashboardDTO, AnalyticsRange } from '../dal';

export interface UnifiedContentSummary {
  publishedPrograms: number;
  draftPrograms: number;
  publishedNews: number;
  draftNews: number;
  visibleSections: number;
  totalSections: number;
  mediaAssets: number;
  mediaBytes: number;
}

export interface AnalyticsDashboardProps {
  initialData: AnalyticsDashboardDTO;
  /** Optional CMS content KPIs to render the unified Overview & Analytics home screen */
  contentSummary?: UnifiedContentSummary;
  /** Optional composable slot for Landing Sections visibility card (Row 2 right) */
  sectionsSlot?: React.ReactNode;
  /** Optional composable slot for Recent Audit Activity card (Row 3 right) */
  auditSlot?: React.ReactNode;
}

type ContentFilter = 'ALL' | 'PROGRAM' | 'NEWS';

const RANGE_OPTIONS = [
  { id: '7d', label: '7 Days' },
  { id: '30d', label: '30 Days' },
  { id: 'all', label: 'All Time' },
] as const;

const CONTENT_FILTER_OPTIONS = [
  { id: 'ALL', label: 'All' },
  { id: 'PROGRAM', label: 'Programs' },
  { id: 'NEWS', label: 'News' },
] as const;

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  if (safe < 60) return `${safe}s`;
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return `${mins}m ${rem}s`;
}

function formatStorageSize(bytes: number): string {
  if (bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function AnalyticsDashboard({
  initialData,
  contentSummary,
  sectionsSlot,
  auditSlot,
}: AnalyticsDashboardProps) {
  const [data, setData] = React.useState<AnalyticsDashboardDTO>(initialData);
  const [range, setRange] = React.useState<AnalyticsRange>(initialData.range);
  const [contentFilter, setContentFilter] = React.useState<ContentFilter>('ALL');
  const [isLoading, setIsLoading] = React.useState(false);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const isFirstRender = React.useRef(true);

  const fetchAnalytics = React.useCallback(async (nextRange: AnalyticsRange) => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(`/api/v1/admin/analytics?range=${nextRange}`, { cache: 'no-store' });
      if (!res.ok) {
        setLoadError('Failed to refresh analytics metrics.');
        return;
      }
      const json = (await res.json()) as AnalyticsDashboardDTO;
      setData(json);
    } catch {
      setLoadError('Unable to reach the Analytics API.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    void fetchAnalytics(range);
  }, [range, fetchAnalytics]);

  const filteredContent = React.useMemo(() => {
    if (contentFilter === 'ALL') return data.contentPerformance;
    return data.contentPerformance.filter((row) => row.contentType === contentFilter);
  }, [data.contentPerformance, contentFilter]);

  const maxDailyValue = React.useMemo(() => {
    let max = 1;
    for (const pt of data.dailySeries) {
      if (pt.visits > max) max = pt.visits;
      if (pt.clicks > max) max = pt.clicks;
    }
    return max;
  }, [data.dailySeries]);

  const maxCtaClicks = React.useMemo(() => {
    return data.topCtas.reduce((acc, item) => Math.max(acc, item.clicks), 1);
  }, [data.topCtas]);

  const { kpis, deviceBreakdown } = data;
  const deltaText =
    kpis.visitsDeltaPct === null
      ? 'Cumulative all-time site visits'
      : `${kpis.visitsDeltaPct >= 0 ? '+' : ''}${kpis.visitsDeltaPct}% vs prior ${range === '7d' ? '7' : '30'} days`;

  const totalDrafts = contentSummary
    ? contentSummary.draftPrograms + contentSummary.draftNews
    : 0;

  return (
    <div className="flex flex-col gap-5">
      {/* Top Toolbar: Range Switcher + Refresh + Export CSV */}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <CmsSegmentedControl
          ariaLabel="Analytics date range"
          value={range}
          options={RANGE_OPTIONS}
          onChange={setRange}
          size="sm"
        />

        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={isLoading}
          onClick={() => void fetchAnalytics(range)}
          className="rounded-full bg-white"
        >
          <RefreshCw className={cn('h-3.5 w-3.5', isLoading && 'animate-spin')} />
          Refresh
        </Button>

        <a
          href={`/api/v1/admin/analytics?range=${range}&format=csv`}
          download
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#CBD5E1] bg-white px-3.5 text-xs font-semibold text-[#040A38] transition-colors hover:bg-[#F4F6FA]"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </a>
      </div>

      {loadError ? (
        <div
          role="alert"
          className="rounded-xl border border-[#FCA5A5] bg-[#FEE2E2] px-4 py-3 text-xs font-medium text-[#991B1B]"
        >
          {loadError}
        </div>
      ) : null}

      {/* Row 1: 4 Unified Hero KPI Cards */}
      <section aria-label="Overview KPIs" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <CmsStatCard
          variant="featured"
          label="Total Site Visits"
          value={kpis.totalVisits.toLocaleString()}
          subtitle={deltaText}
        />

        {contentSummary ? (
          <>
            <CmsStatCard
              label="Avg. Time on Site"
              value={formatDuration(kpis.avgTimeOnSiteSec)}
              subtitle={`${kpis.contentClicks.toLocaleString()} clicks • ${kpis.clickThroughRatePct}% CTR`}
            />

            <CmsStatCard
              label="Published Content"
              value={`${contentSummary.publishedPrograms} / ${contentSummary.publishedNews}`}
              subtitle={`${contentSummary.publishedPrograms} Programs • ${contentSummary.publishedNews} News${totalDrafts > 0 ? ` (${totalDrafts} draft${totalDrafts === 1 ? '' : 's'})` : ''}`}
            />

            <CmsStatCard
              label="Live Campus Sections"
              value={`${contentSummary.visibleSections} / ${contentSummary.totalSections}`}
              subtitle={`${contentSummary.mediaAssets} Media Assets • ${formatStorageSize(contentSummary.mediaBytes)}`}
            />
          </>
        ) : (
          <>
            <CmsStatCard
              label="Content & CTA Clicks"
              value={kpis.contentClicks.toLocaleString()}
              subtitle={`${kpis.clickThroughRatePct}% click-through rate`}
            />

            <CmsStatCard
              label="Avg. Time on Site"
              value={formatDuration(kpis.avgTimeOnSiteSec)}
              subtitle="Active tab dwell (capped 30m)"
            />

            <CmsStatCard
              label="Avg. Time on Content"
              value={formatDuration(kpis.avgTimeOnContentSec)}
              subtitle="Programs & News detail pages"
            />
          </>
        )}
      </section>

      {/* Row 2: Daily Traffic & Engagement Chart + Landing Sections (or Top CTAs) */}
      <div className="grid items-stretch gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <CmsPanelCard
          title="Daily Traffic & Engagement"
          subtitle={`Page views vs. content card clicks over the last ${data.dailySeries.length} days`}
          className="h-full"
          action={
            <div className="flex items-center gap-4 text-[11px] font-semibold text-[#4B5563]">
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="h-2.5 w-2.5 rounded-xs bg-[#040A38]" />
                Site Visits
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="h-2.5 w-2.5 rounded-xs bg-[#2ED45A]" />
                Content Clicks
              </span>
            </div>
          }
          bodyClassName="flex flex-1 flex-col justify-between gap-5 pt-4"
        >
          {/* Paired Bar Chart */}
          <div className="flex min-h-[220px] flex-1 items-end justify-between gap-1.5 overflow-x-auto rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 pb-3 pt-5">
            {data.dailySeries.map((point) => {
              const visitHeight =
                point.visits > 0 ? Math.max(10, Math.round((point.visits / maxDailyValue) * 140)) : 4;
              const clickHeight =
                point.clicks > 0 ? Math.max(10, Math.round((point.clicks / maxDailyValue) * 140)) : 4;

              return (
                <div
                  key={point.dateKey}
                  title={`${point.label}: ${point.visits} visits, ${point.clicks} clicks`}
                  className="flex min-w-[28px] flex-1 flex-col items-center gap-2"
                >
                  <div className="flex h-[144px] items-end gap-1">
                    <div
                      className={cn(
                        'w-3 rounded-t-sm transition-all',
                        point.visits > 0 ? 'bg-[#040A38]' : 'bg-slate-200',
                      )}
                      style={{ height: `${visitHeight}px` }}
                    />
                    <div
                      className={cn(
                        'w-2.5 rounded-t-sm transition-all',
                        point.clicks > 0 ? 'bg-[#2ED45A]' : 'bg-slate-200/80',
                      )}
                      style={{ height: `${clickHeight}px` }}
                    />
                  </div>
                  <span className="truncate font-mono text-[9px] font-medium text-[#64748B]">
                    {point.label}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Stacked Device Breakdown Bar */}
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#4B5563]">
                Device Breakdown
              </span>
              <span className="font-mono text-[11px] font-medium text-[#040A38]">
                Desktop {deviceBreakdown.desktopPct}% &bull; Mobile {deviceBreakdown.mobilePct}%
                {deviceBreakdown.tabletPct > 0 ? ` • Tablet ${deviceBreakdown.tabletPct}%` : ''}
              </span>
            </div>
            <div className="flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full bg-[#E2E8F0]">
              {deviceBreakdown.desktopPct > 0 ? (
                <div
                  className="h-full bg-[#040A38]"
                  style={{ width: `${deviceBreakdown.desktopPct}%` }}
                />
              ) : null}
              {deviceBreakdown.mobilePct > 0 ? (
                <div
                  className="h-full bg-[#2ED45A]"
                  style={{ width: `${deviceBreakdown.mobilePct}%` }}
                />
              ) : null}
              {deviceBreakdown.tabletPct > 0 ? (
                <div
                  className="h-full bg-[#38BDF8]"
                  style={{ width: `${deviceBreakdown.tabletPct}%` }}
                />
              ) : null}
            </div>
          </div>
        </CmsPanelCard>

        {/* Right Slot: Live Landing Sections Toggles (Unified) OR Top CTAs (Standalone) */}
        {sectionsSlot ?? (
          <CmsPanelCard title="Top Clicked Landing CTAs" bodyClassName="flex flex-col gap-3 pt-4">
            {data.topCtas.length === 0 ? (
              <p className="rounded-xl border border-[#E2E8F0] bg-[#F4F6FA] p-4 text-xs text-[#4B5563]">
                No landing CTA clicks recorded in this range yet. Visit <code>/</code> and click
                Hero or Admissions CTAs to see live counts here.
              </p>
            ) : (
              data.topCtas.map((cta) => {
                const widthPct = Math.max(8, Math.round((cta.clicks / maxCtaClicks) * 100));
                return (
                  <div key={cta.slug} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-medium text-[#040A38]">{cta.label}</span>
                      <span className="shrink-0 font-mono font-bold text-[#040A38]">
                        {cta.clicks}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#F4F6FA]">
                      <div
                        className="h-full rounded-full bg-[#040A38]"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </CmsPanelCard>
        )}
      </div>

      {/* Row 3: Top Content Engagement Table + Recent Audit Activity Slot */}
      <div
        className={cn(
          'grid items-start gap-5',
          auditSlot ? 'xl:grid-cols-[minmax(0,1fr)_380px]' : 'grid-cols-1',
        )}
      >
        <CmsPanelCard
          title="Top Content Engagement"
          action={
            <CmsSegmentedControl
              ariaLabel="Content type filter"
              value={contentFilter}
              options={CONTENT_FILTER_OPTIONS}
              onChange={setContentFilter}
              size="sm"
            />
          }
          bodyClassName="p-0 pt-4"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-y border-[#E2E8F0] bg-[#F8FAFC] font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#64748B]">
                <tr>
                  <th className="px-5 py-2.5">Content Page</th>
                  <th className="w-[110px] px-4 py-2.5">Type</th>
                  <th className="w-[80px] px-4 py-2.5">Views</th>
                  <th className="w-[80px] px-4 py-2.5">Clicks</th>
                  <th className="w-[100px] px-4 py-2.5 text-right">Avg Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {filteredContent.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-sm text-[#4B5563]">
                      No program or news engagement recorded for this filter yet. Open a Program or
                      News page on the public site to record live views, clicks, and dwell time.
                    </td>
                  </tr>
                ) : (
                  filteredContent.map((row) => (
                    <tr
                      key={`${row.contentType}:${row.contentSlug}`}
                      className="transition-colors hover:bg-[#F8FAFC]"
                    >
                      <td className="px-5 py-3">
                        <p className="text-[13px] font-semibold text-[#040A38]">{row.title}</p>
                        <p className="font-mono text-[10px] text-[#64748B]">{row.path}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            'inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.04em]',
                            row.contentType === 'PROGRAM'
                              ? 'bg-[#ECFDF5] text-[#14532D]'
                              : 'bg-[#DDF0FF] text-[#040A38]',
                          )}
                        >
                          {row.contentType}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-[13px] font-bold text-[#040A38]">
                        {row.views.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 font-mono text-[13px] font-semibold text-[#14532D]">
                        {row.clicks.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[12px] font-medium text-[#4B5563]">
                        {formatDuration(row.avgTimeSec)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-end border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 py-2.5 text-xs text-[#4B5563]">
            <span className="font-mono text-[11px] font-bold text-[#040A38]">
              {filteredContent.length} tracked item{filteredContent.length === 1 ? '' : 's'}
            </span>
          </div>
        </CmsPanelCard>

        {auditSlot ?? null}
      </div>
    </div>
  );
}
