// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AnalyticsDashboard, formatDuration } from '@/modules/analytics/components/analytics-dashboard';
import { AnalyticsTracker } from '@/modules/analytics/components/analytics-tracker';
import type { AnalyticsDashboardDTO } from '@/modules/analytics/dal';

const MOCK_ANALYTICS: AnalyticsDashboardDTO = {
  range: '30d',
  kpis: {
    totalVisits: 480,
    visitsDeltaPct: 14.5,
    contentClicks: 132,
    clickThroughRatePct: 27.5,
    avgTimeOnSiteSec: 222,
    avgTimeOnContentSec: 258,
  },
  dailySeries: [
    { dateKey: '2026-12-14', label: 'Dec 14', visits: 120, clicks: 35 },
    { dateKey: '2026-12-15', label: 'Dec 15', visits: 160, clicks: 48 },
  ],
  deviceBreakdown: {
    desktopPct: 65,
    mobilePct: 30,
    tabletPct: 5,
    counts: { DESKTOP: 312, MOBILE: 144, TABLET: 24 },
  },
  topCtas: [
    { slug: 'hero-primary-cta', label: 'Hero Primary CTA', clicks: 72 },
    { slug: 'admissions-cta', label: 'About & Admissions CTA', clicks: 34 },
  ],
  contentPerformance: [
    {
      contentType: 'PROGRAM',
      contentSlug: 'robotics-studio',
      title: 'Robotics & Hardware Studio',
      path: '/programs/robotics-studio',
      views: 190,
      clicks: 64,
      avgTimeSec: 258,
      ctrPct: 13.3,
    },
    {
      contentType: 'NEWS',
      contentSlug: 'spring-open-house',
      title: 'Spring Campus Open House',
      path: '/news/spring-open-house',
      views: 110,
      clicks: 29,
      avgTimeSec: 185,
      ctrPct: 6.0,
    },
  ],
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('AnalyticsTracker & AnalyticsDashboard UI', () => {
  it('sends anonymous PAGE_VIEW on mount and CONTENT_CLICK on tracked links without setting cookies', () => {
    const fetchSpy = vi
      .spyOn(global, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify({ accepted: true }), { status: 202 }));
    const sendBeaconMock = vi.fn().mockReturnValue(true);
    Object.defineProperty(navigator, 'sendBeacon', {
      value: sendBeaconMock,
      configurable: true,
    });

    render(
      <div>
        <AnalyticsTracker path="/" contentType="LANDING" />
        <button
          type="button"
          data-analytics-click="true"
          data-analytics-type="PROGRAM"
          data-analytics-slug="robotics-studio"
          data-analytics-path="/programs/robotics-studio"
        >
          View Program
        </button>
      </div>,
    );

    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/v1/public/analytics',
      expect.objectContaining({
        method: 'POST',
        credentials: 'omit',
      }),
    );

    fireEvent.click(screen.getByRole('button', { name: /view program/i }));
    expect(sendBeaconMock).toHaveBeenCalledWith('/api/v1/public/analytics', expect.any(Blob));
    expect(document.cookie).toBe('');
  });

  it('renders KPIs, filters content performance rows, and updates range & Export CSV link', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ...MOCK_ANALYTICS, range: '7d' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    expect(formatDuration(222)).toBe('3m 42s');
    expect(formatDuration(45)).toBe('45s');

    render(<AnalyticsDashboard initialData={MOCK_ANALYTICS} />);

    expect(screen.getByText('480')).toBeInTheDocument();
    expect(screen.getByText('3m 42s')).toBeInTheDocument();
    expect(screen.getAllByText('4m 18s').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Robotics & Hardware Studio')).toBeInTheDocument();
    expect(screen.getByText('Spring Campus Open House')).toBeInTheDocument();

    // Daily bar values and toggleable background trend line render
    expect(screen.getByText('120')).toBeInTheDocument();
    expect(screen.getByText('160')).toBeInTheDocument();
    const trendToggle = screen.getByRole('button', { name: /trend line/i });
    expect(trendToggle).toHaveAttribute('aria-pressed', 'true');
    expect(document.querySelector('[data-trend-line="true"]')).toBeInTheDocument();

    fireEvent.click(trendToggle);
    expect(trendToggle).toHaveAttribute('aria-pressed', 'false');
    expect(document.querySelector('[data-trend-line="true"]')).not.toBeInTheDocument();

    fireEvent.click(trendToggle);
    expect(document.querySelector('[data-trend-line="true"]')).toBeInTheDocument();

    // Filter Content Performance to Programs only
    fireEvent.click(screen.getByRole('button', { name: 'Programs' }));
    expect(screen.getByText('Robotics & Hardware Studio')).toBeInTheDocument();
    expect(screen.queryByText('Spring Campus Open House')).not.toBeInTheDocument();

    // Switch date range to 7 Days -> Export CSV link updates
    fireEvent.click(screen.getByRole('button', { name: '7 Days' }));
    await waitFor(() => {
      expect(screen.getByRole('link', { name: /export csv/i })).toHaveAttribute(
        'href',
        '/api/v1/admin/analytics?range=7d&format=csv',
      );
    });
  });
});
