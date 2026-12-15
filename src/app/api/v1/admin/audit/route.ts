import { Role } from '@prisma/client';
import { NextRequest, NextResponse } from 'next/server';
import { requireRole } from '@/server/auth/guard';
import { handleRouteError, okJson } from '@/server/http/response';
import {
  exportAuditLogsCsvForAdmin,
  listAuditLogsForAdmin,
  parseAuditCategory,
  parseAuditRoleFilter,
} from '@/modules/audit/dal';

/**
 * Read-only Security & Content Audit Log API (ADMIN only).
 * Supports JSON pagination and sanitized CSV export (?format=csv).
 */
export async function GET(request: NextRequest) {
  try {
    const session = await requireRole(Role.ADMIN, request.headers);
    const { searchParams } = new URL(request.url);

    const query = {
      search: searchParams.get('search'),
      category: parseAuditCategory(searchParams.get('category')),
      role: parseAuditRoleFilter(searchParams.get('role')),
      page: Number(searchParams.get('page') ?? '1') || 1,
      pageSize: Number(searchParams.get('pageSize') ?? '25') || 25,
    };

    if (searchParams.get('format')?.toLowerCase() === 'csv') {
      const csv = await exportAuditLogsCsvForAdmin(session.user, query);
      const dateStamp = new Date().toISOString().slice(0, 10);

      return new NextResponse(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="beyond-ai-audit-log-${dateStamp}.csv"`,
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'no-store',
        },
      });
    }

    const result = await listAuditLogsForAdmin(session.user, query);
    return okJson(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
