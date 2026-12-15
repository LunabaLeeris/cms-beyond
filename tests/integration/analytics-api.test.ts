import { NextRequest } from 'next/server';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { GET as getAdminAnalyticsRoute } from '@/app/api/v1/admin/analytics/route';
import { POST as postPublicAnalyticsRoute } from '@/app/api/v1/public/analytics/route';
import { exportAnalyticsCsv, getAnalyticsDashboardData } from '@/modules/analytics/dal';
import { analyticsRateLimiter } from '@/server/security/rate-limit';
import { createTestPrismaClient, resetTestDatabase } from '../helpers/test-db';

const db = createTestPrismaClient();

function buildAnalyticsRequest(body: unknown, options?: { origin?: string; ip?: string }) {
  const origin = options?.origin ?? 'http://localhost:3000';
  return new NextRequest('http://localhost:3000/api/v1/public/analytics', {
    method: 'POST',
    headers: {
      host: 'localhost:3000',
      origin,
      'x-forwarded-for': options?.ip ?? '10.0.0.10',
      'content-type': 'application/json',
    },
    body: JSON.stringify(body),
  });
}

describe('Privacy-first public analytics ingestion, bounds validation, rate limiting, and aggregations', () => {
  beforeAll(async () => {
    await resetTestDatabase(db);
  });

  beforeEach(() => {
    analyticsRateLimiter.clearAll();
  });

  afterAll(async () => {
    analyticsRateLimiter.clearAll();
    await resetTestDatabase(db);
    await db.$disconnect();
  });

  it('rejects unauthenticated access to /api/v1/admin/analytics with 401', async () => {
    const res = await getAdminAnalyticsRoute(
      new NextRequest('http://localhost:3000/api/v1/admin/analytics'),
    );
    expect(res.status).toBe(401);
  });

  it('accepts anonymous events with zero cookies and rejects PII, poisoned dwell times, and cross-origin posts', async () => {
    // Valid PAGE_VIEW accepted with 202 and zero Set-Cookie
    const okRes = await postPublicAnalyticsRoute(
      buildAnalyticsRequest({
        eventType: 'PAGE_VIEW',
        path: '/',
        contentType: 'LANDING',
        deviceType: 'DESKTOP',
      }),
    );
    expect(okRes.status).toBe(202);
    expect(okRes.headers.get('set-cookie')).toBeNull();

    // Extra PII key rejected by Zod .strict() -> 422
    const piiRes = await postPublicAnalyticsRoute(
      buildAnalyticsRequest({
        eventType: 'PAGE_VIEW',
        path: '/',
        contentType: 'LANDING',
        studentEmail: 'kid@example.com',
      }),
    );
    expect(piiRes.status).toBe(422);

    // Poisoned dwell time > 1800s -> 422
    const hugeDwellRes = await postPublicAnalyticsRoute(
      buildAnalyticsRequest({
        eventType: 'TIME_ON_PAGE',
        path: '/programs/robotics-lab',
        contentType: 'PROGRAM',
        contentSlug: 'robotics-lab',
        durationSec: 99999,
      }),
    );
    expect(hugeDwellRes.status).toBe(422);

    // Missing durationSec on TIME_ON_PAGE -> 422
    const missingDwellRes = await postPublicAnalyticsRoute(
      buildAnalyticsRequest({
        eventType: 'TIME_ON_PAGE',
        path: '/',
        contentType: 'LANDING',
      }),
    );
    expect(missingDwellRes.status).toBe(422);

    // Cross-origin request blocked -> 403
    const csrfRes = await postPublicAnalyticsRoute(
      buildAnalyticsRequest(
        {
          eventType: 'PAGE_VIEW',
          path: '/',
          contentType: 'LANDING',
        },
        { origin: 'https://evil.example' },
      ),
    );
    expect(csrfRes.status).toBe(403);
  });

  it('enforces the 60 requests per minute rate limit on public analytics ingestion', async () => {
    for (let i = 0; i < 60; i += 1) {
      const res = await postPublicAnalyticsRoute(
        buildAnalyticsRequest(
          {
            eventType: 'PAGE_VIEW',
            path: '/',
            contentType: 'LANDING',
            deviceType: 'MOBILE',
          },
          { ip: '10.0.0.99' },
        ),
      );
      expect(res.status).toBe(202);
    }

    const throttled = await postPublicAnalyticsRoute(
      buildAnalyticsRequest(
        {
          eventType: 'PAGE_VIEW',
          path: '/',
          contentType: 'LANDING',
          deviceType: 'MOBILE',
        },
        { ip: '10.0.0.99' },
      ),
    );
    expect(throttled.status).toBe(429);
  });

  it('aggregates site visits, clicks, average dwell times, top CTAs, device split, and CSV export accurately', async () => {
    await resetTestDatabase(db);

    await db.program.create({
      data: {
        slug: 'robotics-studio',
        title: 'Robotics & Hardware Studio',
        ageGroup: 'Ages 11-14',
        summary: 'Build autonomous rovers.',
        bodyMarkdown: 'Hands-on robotics curriculum.',
        status: 'PUBLISHED',
      },
    });

    await db.newsItem.create({
      data: {
        slug: 'spring-showcase',
        title: 'Spring Makers Showcase',
        type: 'EVENT',
        excerpt: 'Live youth demos.',
        bodyMarkdown: 'Saturday open campus.',
        status: 'PUBLISHED',
      },
    });

    const eventsToSend = [
      { eventType: 'PAGE_VIEW', path: '/', contentType: 'LANDING', deviceType: 'DESKTOP' },
      { eventType: 'PAGE_VIEW', path: '/', contentType: 'LANDING', deviceType: 'MOBILE' },
      {
        eventType: 'CONTENT_CLICK',
        path: '/',
        contentType: 'LANDING',
        contentSlug: 'hero-primary-cta',
        deviceType: 'DESKTOP',
      },
      {
        eventType: 'CONTENT_CLICK',
        path: '/programs/robotics-studio',
        contentType: 'PROGRAM',
        contentSlug: 'robotics-studio',
        deviceType: 'DESKTOP',
      },
      {
        eventType: 'PAGE_VIEW',
        path: '/programs/robotics-studio',
        contentType: 'PROGRAM',
        contentSlug: 'robotics-studio',
        deviceType: 'DESKTOP',
      },
      {
        eventType: 'TIME_ON_PAGE',
        path: '/',
        contentType: 'LANDING',
        durationSec: 60,
        deviceType: 'DESKTOP',
      },
      {
        eventType: 'TIME_ON_PAGE',
        path: '/programs/robotics-studio',
        contentType: 'PROGRAM',
        contentSlug: 'robotics-studio',
        durationSec: 180,
        deviceType: 'DESKTOP',
      },
      {
        eventType: 'PAGE_VIEW',
        path: '/news/spring-showcase',
        contentType: 'NEWS',
        contentSlug: 'spring-showcase',
        deviceType: 'MOBILE',
      },
      {
        eventType: 'TIME_ON_PAGE',
        path: '/news/spring-showcase',
        contentType: 'NEWS',
        contentSlug: 'spring-showcase',
        durationSec: 120,
        deviceType: 'MOBILE',
      },
    ];

    for (const payload of eventsToSend) {
      const res = await postPublicAnalyticsRoute(buildAnalyticsRequest(payload));
      expect(res.status).toBe(202);
    }

    const dashboard = await getAnalyticsDashboardData('30d');
    expect(dashboard.kpis.totalVisits).toBe(4);
    expect(dashboard.kpis.contentClicks).toBe(2);
    expect(dashboard.kpis.avgTimeOnSiteSec).toBe(120); // (60 + 180 + 120) / 3
    expect(dashboard.kpis.avgTimeOnContentSec).toBe(150); // (180 + 120) / 2
    expect(dashboard.deviceBreakdown.desktopPct).toBe(50);
    expect(dashboard.deviceBreakdown.mobilePct).toBe(50);
    expect(dashboard.topCtas).toEqual([
      { slug: 'hero-primary-cta', label: 'Hero Primary CTA', clicks: 1 },
    ]);

    const roboticsRow = dashboard.contentPerformance.find(
      (r) => r.contentSlug === 'robotics-studio',
    );
    expect(roboticsRow).toMatchObject({
      title: 'Robotics & Hardware Studio',
      contentType: 'PROGRAM',
      views: 1,
      clicks: 1,
      avgTimeSec: 180,
    });

    const csv = await exportAnalyticsCsv('30d');
    expect(csv).toContain('"Robotics & Hardware Studio"');
    expect(csv).toContain('"Spring Makers Showcase"');
  });
});
