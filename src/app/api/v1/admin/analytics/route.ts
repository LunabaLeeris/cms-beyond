import { NextRequest, NextResponse } from 'next/server';
import { requireSession } from '@/server/auth/guard';
import { handleRouteError, okJson } from '@/server/http/response';
import {
  exportAnalyticsCsv,
  getAnalyticsDashboardData,
  parseAnalyticsRange,
} from '@/modules/analytics/dal';

/**
 * Staff CMS Analytics API (ADMIN and EDITOR).
 * Returns PostgreSQL engagement aggregations or sanitized CSV export (?format=csv).
 */
export async function GET(request: NextRequest) {
  try {
    await requireSession(request.headers);
    const { searchParams } = new URL(request.url);
    const range = parseAnalyticsRange(searchParams.get('range'));

    if (searchParams.get('format')?.toLowerCase() === 'csv') {
      const csv = await exportAnalyticsCsv(range);
      const dateStamp = new Date().toISOString().slice(0, 10);
      return new NextResponse(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="beyond-ai-analytics-${range}-${dateStamp}.csv"`,
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'no-store',
        },
      });
    }

    const data = await getAnalyticsDashboardData(range);
    return okJson(data);
  } catch (err) {
    return handleRouteError(err);
  }
}
