import 'server-only';

import { Prisma, Role } from '@prisma/client';
import { prisma } from '@/server/db/prisma';
import { assertStaffRole, type StaffSessionUser } from '@/server/auth/guard';

export type AuditCategoryFilter =
  | 'all'
  | 'auth'
  | 'publish'
  | 'update'
  | 'upload'
  | 'role'
  | 'delete';

export type AuditRoleFilter = 'ALL' | 'ADMIN' | 'EDITOR' | 'SYSTEM';

export interface AuditLogEntryDTO {
  id: string;
  actorEmail: string | null;
  actorRole: Role | null;
  actorName: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  summary: string;
  createdAt: string;
}

export interface AuditLogQuery {
  search?: string | null;
  category?: AuditCategoryFilter | null;
  role?: AuditRoleFilter | null;
  page?: number;
  pageSize?: number;
}

export interface AuditLogListResult {
  logs: AuditLogEntryDTO[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

const VALID_CATEGORIES = new Set<AuditCategoryFilter>([
  'all',
  'auth',
  'publish',
  'update',
  'upload',
  'role',
  'delete',
]);

export function parseAuditCategory(raw: string | null | undefined): AuditCategoryFilter {
  const normalized = (raw ?? 'all').toLowerCase() as AuditCategoryFilter;
  return VALID_CATEGORIES.has(normalized) ? normalized : 'all';
}

export function parseAuditRoleFilter(raw: string | null | undefined): AuditRoleFilter {
  const normalized = (raw ?? 'ALL').toUpperCase();
  if (normalized === 'ADMIN' || normalized === 'EDITOR' || normalized === 'SYSTEM') {
    return normalized;
  }
  return 'ALL';
}

function buildAuditWhere(query: AuditLogQuery): Prisma.AuditLogWhereInput {
  const conditions: Prisma.AuditLogWhereInput[] = [];

  const category = parseAuditCategory(query.category);
  if (category === 'auth') {
    conditions.push({
      OR: [
        { action: { contains: 'LOGIN', mode: 'insensitive' } },
        { action: { contains: 'LOGOUT', mode: 'insensitive' } },
        { entityType: { equals: 'Auth', mode: 'insensitive' } },
      ],
    });
  } else if (category === 'publish') {
    conditions.push({
      action: { contains: 'PUBLISH', mode: 'insensitive' },
    });
  } else if (category === 'update') {
    conditions.push({
      OR: [
        { action: { contains: 'UPDATE', mode: 'insensitive' } },
        { action: { contains: 'CREATE', mode: 'insensitive' } },
        { action: { contains: 'SETTINGS', mode: 'insensitive' } },
        { action: { contains: 'SECTION', mode: 'insensitive' } },
      ],
    });
  } else if (category === 'upload') {
    conditions.push({
      OR: [
        { action: { contains: 'MEDIA', mode: 'insensitive' } },
        { action: { contains: 'UPLOAD', mode: 'insensitive' } },
        { entityType: { in: ['MediaAsset', 'MediaFolder'] } },
      ],
    });
  } else if (category === 'role') {
    conditions.push({
      OR: [
        { action: { contains: 'ROLE', mode: 'insensitive' } },
        { action: { contains: 'STAFF', mode: 'insensitive' } },
        { entityType: { equals: 'User', mode: 'insensitive' } },
      ],
    });
  } else if (category === 'delete') {
    conditions.push({
      action: { contains: 'DELETE', mode: 'insensitive' },
    });
  }

  const roleFilter = parseAuditRoleFilter(query.role);
  if (roleFilter === 'ADMIN') {
    conditions.push({ actorRole: Role.ADMIN });
  } else if (roleFilter === 'EDITOR') {
    conditions.push({ actorRole: Role.EDITOR });
  } else if (roleFilter === 'SYSTEM') {
    conditions.push({ actorRole: null });
  }

  const search = query.search?.trim();
  if (search) {
    conditions.push({
      OR: [
        { actorEmail: { contains: search, mode: 'insensitive' } },
        { action: { contains: search, mode: 'insensitive' } },
        { entityType: { contains: search, mode: 'insensitive' } },
        { entityId: { contains: search, mode: 'insensitive' } },
        { summary: { contains: search, mode: 'insensitive' } },
      ],
    });
  }

  return conditions.length > 0 ? { AND: conditions } : {};
}

export async function listAuditLogsForAdmin(
  actor: StaffSessionUser,
  query: AuditLogQuery = {},
): Promise<AuditLogListResult> {
  assertStaffRole(actor, Role.ADMIN);

  const pageSize = Math.min(100, Math.max(1, Number(query.pageSize) || 25));
  const requestedPage = Math.max(1, Number(query.page) || 1);
  const where = buildAuditWhere(query);

  const totalCount = await prisma.auditLog.count({ where });
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const page = Math.min(requestedPage, totalPages);

  const rows = await prisma.auditLog.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    skip: (page - 1) * pageSize,
    take: pageSize,
    include: {
      actor: {
        select: { name: true },
      },
    },
  });

  const logs: AuditLogEntryDTO[] = rows.map((row) => ({
    id: row.id,
    actorEmail: row.actorEmail,
    actorRole: row.actorRole,
    actorName: row.actor?.name ?? null,
    action: row.action,
    entityType: row.entityType,
    entityId: row.entityId,
    summary: row.summary,
    createdAt: row.createdAt.toISOString(),
  }));

  return {
    logs,
    totalCount,
    page,
    pageSize,
    totalPages,
  };
}

/**
 * Escapes a single CSV field using RFC 4180 quoting and neutralizes
 * spreadsheet formula-injection prefixes (=, +, -, @, tab, CR).
 */
export function escapeCsvCell(raw: string | null | undefined): string {
  let value = (raw ?? '').replace(/\r?\n/g, ' ');
  if (/^[=+\-@\t\r]/.test(value)) {
    value = `'${value}`;
  }
  const escaped = value.replace(/"/g, '""');
  return `"${escaped}"`;
}

export async function exportAuditLogsCsvForAdmin(
  actor: StaffSessionUser,
  query: AuditLogQuery = {},
): Promise<string> {
  assertStaffRole(actor, Role.ADMIN);

  const where = buildAuditWhere(query);
  const rows = await prisma.auditLog.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: 1000,
    include: {
      actor: {
        select: { name: true },
      },
    },
  });

  const header = ['Timestamp', 'Actor Name', 'Actor Email', 'Role', 'Action', 'Entity', 'Entity ID', 'Summary']
    .map(escapeCsvCell)
    .join(',');

  const lines = rows.map((row) =>
    [
      row.createdAt.toISOString(),
      row.actor?.name ?? '',
      row.actorEmail ?? 'system',
      row.actorRole ?? 'SYSTEM',
      row.action,
      row.entityType,
      row.entityId ?? '',
      row.summary,
    ]
      .map(escapeCsvCell)
      .join(','),
  );

  return [header, ...lines].join('\r\n');
}
