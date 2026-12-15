import 'server-only';

import type { AnalyticsContentType, DeviceType } from '@prisma/client';
import { prisma } from '@/server/db/prisma';
import { ValidationError, type FieldErrorDetail } from '@/server/http/errors';
import { escapeCsvCell } from '@/modules/audit/dal';
import { analyticsEventInputSchema } from './schema';

export type AnalyticsRange = '7d' | '30d' | 'all';

export interface AnalyticsKpisDTO {
  totalVisits: number;
  visitsDeltaPct: number | null;
  contentClicks: number;
  clickThroughRatePct: number;
  avgTimeOnSiteSec: number;
  avgTimeOnContentSec: number;
}

export interface DailyAnalyticsPointDTO {
  dateKey: string;
  label: string;
  visits: number;
  clicks: number;
}

export interface DeviceBreakdownDTO {
  desktopPct: number;
  mobilePct: number;
  tabletPct: number;
  counts: {
    DESKTOP: number;
    MOBILE: number;
    TABLET: number;
  };
}

export interface TopCtaItemDTO {
  slug: string;
  label: string;
  clicks: number;
}

export interface ContentPerformanceRowDTO {
  contentType: 'PROGRAM' | 'NEWS';
  contentSlug: string;
  title: string;
  path: string;
  views: number;
  clicks: number;
  avgTimeSec: number;
  ctrPct: number;
}

export interface AnalyticsDashboardDTO {
  range: AnalyticsRange;
  kpis: AnalyticsKpisDTO;
  dailySeries: DailyAnalyticsPointDTO[];
  deviceBreakdown: DeviceBreakdownDTO;
  topCtas: TopCtaItemDTO[];
  contentPerformance: ContentPerformanceRowDTO[];
}

const CTA_LABELS: Record<string, string> = {
  'hero-primary-cta': 'Hero Primary CTA',
  'hero-secondary-cta': 'Hero Secondary CTA',
  'admissions-cta': 'About & Admissions CTA',
  'admissions-events-cta': 'Upcoming Events CTA',
  'announcement-banner': 'Announcement Banner Link',
};

export function parseAnalyticsRange(raw: string | null | undefined): AnalyticsRange {
  if (raw === '7d' || raw === '30d' || raw === 'all') {
    return raw;
  }
  return '30d';
}

function zodIssuesToDetails(
  issues: Array<{ path: (string | number | symbol)[]; message: string }>,
): FieldErrorDetail[] {
  return issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.map(String).join('.') : 'body',
    message: issue.message,
  }));
}

function toUtcDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function formatShortDayLabel(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function humanizeSlug(slug: string): string {
  return slug
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

/**
 * Validates and persists a single anonymous, cookie-free analytics event.
 * Rejects extra PII fields and dwell times outside 0..1800s via Zod .strict().
 */
export async function recordAnalyticsEvent(rawInput: unknown): Promise<{ id: string }> {
  const parsed = analyticsEventInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(
      'Invalid analytics event payload',
      zodIssuesToDetails(parsed.error.issues),
    );
  }

  const data = parsed.data;
  const created = await prisma.analyticsEvent.create({
    data: {
      eventType: data.eventType,
      path: data.path,
      contentType: data.contentType as AnalyticsContentType,
      contentSlug: data.contentSlug ?? null,
      durationSec: data.eventType === 'TIME_ON_PAGE' ? (data.durationSec ?? 0) : null,
      deviceType: data.deviceType as DeviceType,
    },
    select: { id: true },
  });

  return created;
}

export async function getAnalyticsDashboardData(
  range: AnalyticsRange = '30d',
  now: Date = new Date(),
): Promise<AnalyticsDashboardDTO> {
  const windowDays = range === '7d' ? 7 : range === '30d' ? 30 : null;
  const startDate = windowDays ? new Date(now.getTime() - windowDays * 24 * 60 * 60 * 1000) : null;
  const prevStartDate =
    windowDays && startDate
      ? new Date(startDate.getTime() - windowDays * 24 * 60 * 60 * 1000)
      : null;

  const [events, prevVisitsCount, programs, newsItems] = await Promise.all([
    prisma.analyticsEvent.findMany({
      where: startDate ? { createdAt: { gte: startDate } } : undefined,
      select: {
        eventType: true,
        path: true,
        contentType: true,
        contentSlug: true,
        durationSec: true,
        deviceType: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'asc' },
    }),
    prevStartDate && startDate
      ? prisma.analyticsEvent.count({
          where: {
            eventType: 'PAGE_VIEW',
            createdAt: { gte: prevStartDate, lt: startDate },
          },
        })
      : Promise.resolve<number | null>(null),
    prisma.program.findMany({
      select: { slug: true, title: true },
    }),
    prisma.newsItem.findMany({
      select: { slug: true, title: true },
    }),
  ]);

  const programTitles = new Map(programs.map((p) => [p.slug, p.title]));
  const newsTitles = new Map(newsItems.map((n) => [n.slug, n.title]));

  let totalVisits = 0;
  let contentClicks = 0;
  let siteDwellSum = 0;
  let siteDwellCount = 0;
  let contentDwellSum = 0;
  let contentDwellCount = 0;

  const deviceCounts = { DESKTOP: 0, MOBILE: 0, TABLET: 0 };
  const ctaClicks = new Map<string, number>();

  interface ContentAccumulator {
    contentType: 'PROGRAM' | 'NEWS';
    contentSlug: string;
    views: number;
    clicks: number;
    dwellSum: number;
    dwellCount: number;
  }
  const contentMap = new Map<string, ContentAccumulator>();

  // Daily series buckets (7 days for 7d, 14 days for 30d/all)
  const chartDays = range === '7d' ? 7 : 14;
  const dailyMap = new Map<string, DailyAnalyticsPointDTO>();
  const todayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  for (let i = chartDays - 1; i >= 0; i -= 1) {
    const day = new Date(todayUtc.getTime() - i * 24 * 60 * 60 * 1000);
    const key = toUtcDateKey(day);
    dailyMap.set(key, {
      dateKey: key,
      label: formatShortDayLabel(day),
      visits: 0,
      clicks: 0,
    });
  }

  for (const ev of events) {
    const dayBucket = dailyMap.get(toUtcDateKey(ev.createdAt));

    if (ev.eventType === 'PAGE_VIEW') {
      totalVisits += 1;
      deviceCounts[ev.deviceType] += 1;
      if (dayBucket) dayBucket.visits += 1;
    } else if (ev.eventType === 'CONTENT_CLICK') {
      contentClicks += 1;
      if (dayBucket) dayBucket.clicks += 1;

      if (ev.contentType === 'LANDING' && ev.contentSlug) {
        ctaClicks.set(ev.contentSlug, (ctaClicks.get(ev.contentSlug) ?? 0) + 1);
      }
    } else if (ev.eventType === 'TIME_ON_PAGE' && typeof ev.durationSec === 'number') {
      siteDwellSum += ev.durationSec;
      siteDwellCount += 1;

      if (ev.contentType === 'PROGRAM' || ev.contentType === 'NEWS') {
        contentDwellSum += ev.durationSec;
        contentDwellCount += 1;
      }
    }

    if ((ev.contentType === 'PROGRAM' || ev.contentType === 'NEWS') && ev.contentSlug) {
      const key = `${ev.contentType}:${ev.contentSlug}`;
      let acc = contentMap.get(key);
      if (!acc) {
        acc = {
          contentType: ev.contentType,
          contentSlug: ev.contentSlug,
          views: 0,
          clicks: 0,
          dwellSum: 0,
          dwellCount: 0,
        };
        contentMap.set(key, acc);
      }

      if (ev.eventType === 'PAGE_VIEW') {
        acc.views += 1;
      } else if (ev.eventType === 'CONTENT_CLICK') {
        acc.clicks += 1;
      } else if (ev.eventType === 'TIME_ON_PAGE' && typeof ev.durationSec === 'number') {
        acc.dwellSum += ev.durationSec;
        acc.dwellCount += 1;
      }
    }
  }

  const visitsDeltaPct =
    prevVisitsCount === null
      ? null
      : prevVisitsCount === 0
        ? totalVisits > 0
          ? 100
          : 0
        : Math.round(((totalVisits - prevVisitsCount) / prevVisitsCount) * 1000) / 10;

  const clickThroughRatePct =
    totalVisits > 0 ? Math.round((contentClicks / totalVisits) * 1000) / 10 : 0;

  const avgTimeOnSiteSec = siteDwellCount > 0 ? Math.round(siteDwellSum / siteDwellCount) : 0;
  const avgTimeOnContentSec =
    contentDwellCount > 0 ? Math.round(contentDwellSum / contentDwellCount) : 0;

  const deviceTotal = deviceCounts.DESKTOP + deviceCounts.MOBILE + deviceCounts.TABLET;
  const deviceBreakdown: DeviceBreakdownDTO = {
    desktopPct: deviceTotal > 0 ? Math.round((deviceCounts.DESKTOP / deviceTotal) * 100) : 0,
    mobilePct: deviceTotal > 0 ? Math.round((deviceCounts.MOBILE / deviceTotal) * 100) : 0,
    tabletPct: deviceTotal > 0 ? Math.round((deviceCounts.TABLET / deviceTotal) * 100) : 0,
    counts: deviceCounts,
  };

  const topCtas: TopCtaItemDTO[] = [...ctaClicks.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([slug, clicks]) => ({
      slug,
      label: CTA_LABELS[slug] ?? humanizeSlug(slug),
      clicks,
    }));

  const contentPerformance: ContentPerformanceRowDTO[] = [...contentMap.values()]
    .map((acc) => {
      const title =
        acc.contentType === 'PROGRAM'
          ? (programTitles.get(acc.contentSlug) ?? humanizeSlug(acc.contentSlug))
          : (newsTitles.get(acc.contentSlug) ?? humanizeSlug(acc.contentSlug));
      const path =
        acc.contentType === 'PROGRAM'
          ? `/programs/${acc.contentSlug}`
          : `/news/${acc.contentSlug}`;
      const avgTimeSec = acc.dwellCount > 0 ? Math.round(acc.dwellSum / acc.dwellCount) : 0;
      const ctrBase = Math.max(acc.views, totalVisits > 0 ? totalVisits : 0);
      const ctrPct = ctrBase > 0 ? Math.round((acc.clicks / ctrBase) * 1000) / 10 : 0;

      return {
        contentType: acc.contentType,
        contentSlug: acc.contentSlug,
        title,
        path,
        views: acc.views,
        clicks: acc.clicks,
        avgTimeSec,
        ctrPct,
      };
    })
    .sort((a, b) => b.views + b.clicks - (a.views + a.clicks));

  return {
    range,
    kpis: {
      totalVisits,
      visitsDeltaPct,
      contentClicks,
      clickThroughRatePct,
      avgTimeOnSiteSec,
      avgTimeOnContentSec,
    },
    dailySeries: [...dailyMap.values()],
    deviceBreakdown,
    topCtas,
    contentPerformance,
  };
}

export async function exportAnalyticsCsv(range: AnalyticsRange = '30d'): Promise<string> {
  const snapshot = await getAnalyticsDashboardData(range);
  const header = [
    'Content Title',
    'Path',
    'Type',
    'Views',
    'Clicks',
    'Avg Time (sec)',
    'Engagement Rate (%)',
  ]
    .map(escapeCsvCell)
    .join(',');

  const rows = snapshot.contentPerformance.map((row) =>
    [
      row.title,
      row.path,
      row.contentType,
      String(row.views),
      String(row.clicks),
      String(row.avgTimeSec),
      String(row.ctrPct),
    ]
      .map(escapeCsvCell)
      .join(','),
  );

  return [header, ...rows].join('\r\n');
}
