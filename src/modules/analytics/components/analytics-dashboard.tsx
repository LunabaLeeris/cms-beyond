'use client';

import * as React from 'react';
import { Download, RefreshCw, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { AnalyticsDashboardDTO, AnalyticsRange } from '../dal';

export interface AnalyticsDashboardProps {
  initialData: AnalyticsDashboardDTO;
}

type ContentFilter = 'ALL' | 'PROGRAM' | 'NEWS';

const RANGE_OPTIONS: Array<{ id: AnalyticsRange; label: string }> = [
  { id: '7d', label: '7 Days' },
  { id: '30d', label: '30 Days' },
  { id: 'all', label: 'All Time' },
];

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  if (safe < 60) return `${safe}s`;
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return `${mins}m ${rem}s`;
}

export function AnalyticsDashboard({ initialData }: AnalyticsDashboardProps) {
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

  return (
    <div className="flex flex-col gap-5">
      {/* Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge variant="outline" className="border-zinc-500 bg-white text-zinc-700">
            Privacy-First • Zero Cookies / Zero Minor PII
          </Badge>
          <span className="text-xs text-zinc-500">Self-hosted PostgreSQL event aggregation</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5" role="group" aria-label="Analytics date range">
            {RANGE_OPTIONS.map((opt) => {
              const active = range === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRange(opt.id)}
                  className={cn(
                    'rounded-full px-3 py-1 text-xs font-semibold transition-colors',
                    active
                      ? 'bg-zinc-900 text-white'
                      : 'border border-zinc-300 bg-zinc-100 text-zinc-900 hover:bg-zinc-200',
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={isLoading}
            onClick={() => void fetchAnalytics(range)}
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isLoading && 'animate-spin')} />
            Refresh
          </Button>

          <a
            href={`/api/v1/admin/analytics?range=${range}&format=csv`}
            download
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-zinc-600 bg-white px-3.5 text-xs font-semibold text-zinc-900 transition-colors hover:bg-zinc-100"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </a>
        </div>
      </div>

      {loadError ? (
        <div
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-xs font-medium text-red-900"
        >
          {loadError}
        </div>
      ) : null}

      {/* 4 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex flex-col gap-1.5 rounded-xl border border-zinc-300 bg-white px-5 py-4">
          <span className="text-xs font-semibold text-zinc-500">Total Site Visits</span>
          <span className="text-3xl font-bold leading-10 text-zinc-900">
            {kpis.totalVisits.toLocaleString()}
          </span>
          <span className="text-xs text-zinc-500">{deltaText}</span>
        </div>

        <div className="flex flex-col gap-1.5 rounded-xl border border-zinc-300 bg-white px-5 py-4">
          <span className="text-xs font-semibold text-zinc-500">Content &amp; CTA Clicks</span>
          <span className="text-3xl font-bold leading-10 text-zinc-900">
            {kpis.contentClicks.toLocaleString()}
          </span>
          <span className="text-xs text-zinc-500">
            {kpis.clickThroughRatePct}% click-through rate
          </span>
        </div>

        <div className="flex flex-col gap-1.5 rounded-xl border border-zinc-300 bg-white px-5 py-4">
          <span className="text-xs font-semibold text-zinc-500">Avg. Time on Site</span>
          <span className="text-3xl font-bold leading-10 text-zinc-900">
            {formatDuration(kpis.avgTimeOnSiteSec)}
          </span>
          <span className="text-xs text-zinc-500">Active tab dwell (capped 30m)</span>
        </div>

        <div className="flex flex-col gap-1.5 rounded-xl border border-zinc-300 bg-white px-5 py-4">
          <span className="text-xs font-semibold text-zinc-500">Avg. Time on Content</span>
          <span className="text-3xl font-bold leading-10 text-zinc-900">
            {formatDuration(kpis.avgTimeOnContentSec)}
          </span>
          <span className="text-xs text-zinc-500">Programs &amp; News detail pages</span>
        </div>
      </div>

      {/* Middle Charts Row */}
      <div className="grid items-stretch gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        {/* Daily Paired Bar Chart */}
        <section className="flex flex-col justify-between gap-4 rounded-xl border border-zinc-300 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-bold text-zinc-900">
                Daily Site Visits &amp; Content Clicks (Last {data.dailySeries.length} Days)
              </h2>
              <p className="text-xs text-zinc-500">
                Dark bar = Site Visits • Light bar = Content Clicks
              </p>
            </div>
            <Badge variant="secondary" className="text-[11px]">
              {deviceBreakdown.desktopPct}% Desktop • {deviceBreakdown.mobilePct}% Mobile
              {deviceBreakdown.tabletPct > 0 ? ` • ${deviceBreakdown.tabletPct}% Tablet` : ''}
            </Badge>
          </div>

          <div className="flex h-[185px] items-end justify-between gap-1.5 overflow-x-auto rounded-lg border border-zinc-300 bg-zinc-100 px-3 pb-2.5 pt-4">
            {data.dailySeries.map((point) => {
              const visitHeight =
                point.visits > 0 ? Math.max(8, Math.round((point.visits / maxDailyValue) * 128)) : 4;
              const clickHeight =
                point.clicks > 0 ? Math.max(8, Math.round((point.clicks / maxDailyValue) * 128)) : 4;

              return (
                <div
                  key={point.dateKey}
                  title={`${point.label}: ${point.visits} visits, ${point.clicks} clicks`}
                  className="flex min-w-[28px] flex-1 flex-col items-center gap-1.5"
                >
                  <div className="flex h-[132px] items-end gap-1">
                    <div
                      className={cn(
                        'w-3 rounded-sm transition-all',
                        point.visits > 0 ? 'bg-zinc-900' : 'bg-zinc-300',
                      )}
                      style={{ height: `${visitHeight}px` }}
                    />
                    <div
                      className={cn(
                        'w-2.5 rounded-sm border transition-all',
                        point.clicks > 0
                          ? 'border-zinc-600 bg-zinc-200'
                          : 'border-zinc-300 bg-zinc-200/60',
                      )}
                      style={{ height: `${clickHeight}px` }}
                    />
                  </div>
                  <span className="truncate text-[10px] font-medium text-zinc-500">
                    {point.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Top Clicked Landing CTAs + Device Split */}
        <section className="flex flex-col justify-between gap-4 rounded-xl border border-zinc-300 bg-white p-5">
          <div className="flex flex-col gap-3">
            <h2 className="text-[15px] font-bold text-zinc-900">Top Clicked Landing CTAs</h2>

            {data.topCtas.length === 0 ? (
              <p className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 text-xs text-zinc-500">
                No landing CTA clicks recorded in this range yet. Visit <code>/</code> and click
                Hero or Admissions CTAs to see live counts here.
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {data.topCtas.map((cta) => {
                  const widthPct = Math.max(8, Math.round((cta.clicks / maxCtaClicks) * 100));
                  return (
                    <div key={cta.slug} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-medium text-zinc-900">{cta.label}</span>
                        <span className="shrink-0 font-bold text-zinc-900">
                          {cta.clicks} click{cta.clicks === 1 ? '' : 's'}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
                        <div
                          className="h-full rounded-full bg-zinc-900"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="border-t border-zinc-200 pt-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Device Breakdown (Page Views)
            </p>
            <div className="mt-2 grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-md border border-zinc-200 bg-zinc-50 p-2">
                <p className="font-bold text-zinc-900">{deviceBreakdown.desktopPct}%</p>
                <p className="text-[11px] text-zinc-500">Desktop</p>
              </div>
              <div className="rounded-md border border-zinc-200 bg-zinc-50 p-2">
                <p className="font-bold text-zinc-900">{deviceBreakdown.mobilePct}%</p>
                <p className="text-[11px] text-zinc-500">Mobile</p>
              </div>
              <div className="rounded-md border border-zinc-200 bg-zinc-50 p-2">
                <p className="font-bold text-zinc-900">{deviceBreakdown.tabletPct}%</p>
                <p className="text-[11px] text-zinc-500">Tablet</p>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Content Performance Table */}
      <section className="overflow-hidden rounded-xl border border-zinc-300 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-300 px-5 py-3.5">
          <h2 className="text-[15px] font-bold text-zinc-900">
            Content Performance (Programs &amp; News/Events)
          </h2>

          <div className="flex items-center gap-1.5" role="group" aria-label="Content type filter">
            {(
              [
                { id: 'ALL', label: 'All Content' },
                { id: 'PROGRAM', label: 'Programs' },
                { id: 'NEWS', label: 'News & Events' },
              ] as const
            ).map((pill) => {
              const active = contentFilter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setContentFilter(pill.id)}
                  className={cn(
                    'rounded-full px-3 py-1 text-xs font-semibold transition-colors',
                    active
                      ? 'bg-zinc-900 text-white'
                      : 'border border-zinc-300 bg-zinc-100 text-zinc-900 hover:bg-zinc-200',
                  )}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-300 bg-zinc-100 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              <tr>
                <th className="px-5 py-2.5">Content Title &amp; Path</th>
                <th className="w-[120px] px-4 py-2.5">Type</th>
                <th className="w-[95px] px-4 py-2.5">Views</th>
                <th className="w-[95px] px-4 py-2.5">Clicks</th>
                <th className="w-[140px] px-4 py-2.5">Avg. Time Spent</th>
                <th className="w-[85px] px-4 py-2.5 text-right">CTR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {filteredContent.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-zinc-500">
                    No program or news engagement recorded for this filter yet. Open a Program or
                    News page on the public site to record live views, clicks, and dwell time.
                  </td>
                </tr>
              ) : (
                filteredContent.map((row) => (
                  <tr key={`${row.contentType}:${row.contentSlug}`}>
                    <td className="px-5 py-3">
                      <p className="text-[13px] font-semibold text-zinc-900">{row.title}</p>
                      <p className="text-[11px] text-zinc-500">{row.path}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="secondary" className="text-[11px]">
                        {row.contentType}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-[13px] font-semibold text-zinc-900">
                      {row.views.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-[13px] font-semibold text-zinc-900">
                      {row.clicks.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-[13px] font-bold text-zinc-900">
                      {formatDuration(row.avgTimeSec)}
                    </td>
                    <td className="px-4 py-3 text-right text-[13px] font-medium text-zinc-600">
                      {row.ctrPct}%
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Youth-Safe Privacy Notice Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 bg-zinc-100 px-5 py-3 text-xs text-zinc-600">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 shrink-0 text-zinc-900" />
            Youth-safe first-party analytics: zero cookies, zero third-party scripts, zero IP or
            student PII stored.
          </span>
          <span className="font-semibold text-zinc-900">
            Showing {filteredContent.length} tracked item{filteredContent.length === 1 ? '' : 's'}
          </span>
        </div>
      </section>
    </div>
  );
}
