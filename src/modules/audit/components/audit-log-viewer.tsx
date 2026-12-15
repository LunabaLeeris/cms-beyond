'use client';

import * as React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  RefreshCw,
  Search,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type {
  AuditCategoryFilter,
  AuditLogEntryDTO,
  AuditLogListResult,
  AuditRoleFilter,
} from '../dal';

export interface AuditLogViewerProps {
  initialData: AuditLogListResult;
}

const CATEGORY_PILLS: Array<{ id: AuditCategoryFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'auth', label: 'Auth' },
  { id: 'publish', label: 'Publish' },
  { id: 'update', label: 'Update' },
  { id: 'upload', label: 'Upload' },
  { id: 'role', label: 'Role' },
  { id: 'delete', label: 'Delete' },
];

function isHighlightedSecurityAction(action: string): boolean {
  const upper = action.toUpperCase();
  return (
    upper.includes('FAIL') ||
    upper.includes('RATE_LIMIT') ||
    upper.includes('DEACTIVAT') ||
    upper.includes('DELETE')
  );
}

function formatAuditTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function formatActorDisplay(entry: AuditLogEntryDTO): string {
  const label = entry.actorName ?? entry.actorEmail ?? 'System';
  return entry.actorRole ? `${label} (${entry.actorRole})` : label;
}

export function AuditLogViewer({ initialData }: AuditLogViewerProps) {
  const [data, setData] = React.useState<AuditLogListResult>(initialData);
  const [searchInput, setSearchInput] = React.useState('');
  const [appliedSearch, setAppliedSearch] = React.useState('');
  const [category, setCategory] = React.useState<AuditCategoryFilter>('all');
  const [roleFilter, setRoleFilter] = React.useState<AuditRoleFilter>('ALL');
  const [page, setPage] = React.useState<number>(initialData.page);
  const [isLoading, setIsLoading] = React.useState(false);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const isFirstRender = React.useRef(true);

  const fetchLogs = React.useCallback(
    async (params: {
      search: string;
      category: AuditCategoryFilter;
      role: AuditRoleFilter;
      page: number;
    }) => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const qs = new URLSearchParams();
        if (params.search.trim()) qs.set('search', params.search.trim());
        if (params.category !== 'all') qs.set('category', params.category);
        if (params.role !== 'ALL') qs.set('role', params.role);
        qs.set('page', String(params.page));
        qs.set('pageSize', String(initialData.pageSize));

        const res = await fetch(`/api/v1/admin/audit?${qs.toString()}`, { cache: 'no-store' });
        if (!res.ok) {
          setLoadError('Failed to load audit events.');
          return;
        }
        const json = (await res.json()) as AuditLogListResult;
        setData(json);
      } catch {
        setLoadError('Unable to reach the Audit Log API.');
      } finally {
        setIsLoading(false);
      }
    },
    [initialData.pageSize],
  );

  React.useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    void fetchLogs({
      search: appliedSearch,
      category,
      role: roleFilter,
      page,
    });
  }, [appliedSearch, category, roleFilter, page, fetchLogs]);

  function handleSearchSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPage(1);
    setAppliedSearch(searchInput);
  }

  function buildCsvExportUrl(): string {
    const qs = new URLSearchParams();
    qs.set('format', 'csv');
    if (appliedSearch.trim()) qs.set('search', appliedSearch.trim());
    if (category !== 'all') qs.set('category', category);
    if (roleFilter !== 'ALL') qs.set('role', roleFilter);
    return `/api/v1/admin/audit?${qs.toString()}`;
  }

  const startItem = data.totalCount === 0 ? 0 : (data.page - 1) * data.pageSize + 1;
  const endItem = Math.min(data.totalCount, data.page * data.pageSize);

  return (
    <div className="flex flex-col gap-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge variant="default">ADMIN ONLY</Badge>
          <p className="text-sm text-zinc-600">
            Append-only security &amp; content mutation trail stored in PostgreSQL
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isLoading}
            onClick={() =>
              void fetchLogs({
                search: appliedSearch,
                category,
                role: roleFilter,
                page,
              })
            }
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isLoading && 'animate-spin')} />
            Refresh
          </Button>
          <a
            href={buildCsvExportUrl()}
            download
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-zinc-600 bg-white px-3.5 text-xs font-semibold text-zinc-900 transition-colors hover:bg-zinc-100"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </a>
        </div>
      </div>

      {/* Filters Row */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <form onSubmit={handleSearchSubmit} className="relative flex min-w-[240px] flex-1 gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search actor, action, entity, or summary..."
                className="h-9 bg-white pl-8 text-xs"
              />
            </div>
            <Button type="submit" size="sm" variant="outline" className="h-9 bg-white text-xs">
              Search
            </Button>
            {appliedSearch ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-9 text-xs"
                onClick={() => {
                  setSearchInput('');
                  setAppliedSearch('');
                  setPage(1);
                }}
              >
                Clear
              </Button>
            ) : null}
          </form>

          <select
            aria-label="Filter by actor role"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value as AuditRoleFilter);
              setPage(1);
            }}
            className="h-9 rounded-md border border-zinc-300 bg-white px-3 text-xs font-medium text-zinc-900"
          >
            <option value="ALL">All Roles</option>
            <option value="ADMIN">ADMIN</option>
            <option value="EDITOR">EDITOR</option>
            <option value="SYSTEM">System / Unauthenticated</option>
          </select>
        </div>

        {/* Action Category Pills */}
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Action filters">
          {CATEGORY_PILLS.map((pill) => {
            const active = category === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => {
                  setCategory(pill.id);
                  setPage(1);
                }}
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

      {loadError ? (
        <div
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-xs font-medium text-red-900"
        >
          {loadError}
        </div>
      ) : null}

      {/* Read-Only Audit Table */}
      <div className="overflow-hidden rounded-xl border border-zinc-300 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-300 bg-zinc-100 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              <tr>
                <th className="w-[130px] px-4 py-3">Timestamp</th>
                <th className="w-[180px] px-4 py-3">Actor</th>
                <th className="w-[165px] px-4 py-3">Action</th>
                <th className="w-[130px] px-4 py-3">Entity</th>
                <th className="px-4 py-3">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {data.logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-sm text-zinc-500">
                    No audit events match your current filters.
                  </td>
                </tr>
              ) : (
                data.logs.map((entry) => {
                  const highlighted = isHighlightedSecurityAction(entry.action);
                  return (
                    <tr
                      key={entry.id}
                      className={cn(highlighted ? 'bg-zinc-100' : 'bg-white')}
                    >
                      <td className="whitespace-nowrap px-4 py-3 text-zinc-500">
                        {formatAuditTimestamp(entry.createdAt)}
                      </td>
                      <td className="px-4 py-3 font-semibold text-zinc-900">
                        <span className="block truncate" title={entry.actorEmail ?? 'System'}>
                          {formatActorDisplay(entry)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={highlighted ? 'default' : 'outline'}
                          className={cn(
                            'text-[11px]',
                            !highlighted && 'border-zinc-500 text-zinc-700',
                          )}
                        >
                          {entry.action}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 font-medium text-zinc-600">
                        <span>{entry.entityType}</span>
                        {entry.entityId ? (
                          <span className="block truncate font-mono text-[10px] text-zinc-400">
                            {entry.entityId.slice(0, 12)}
                          </span>
                        ) : null}
                      </td>
                      <td
                        className={cn(
                          'px-4 py-3 text-[13px] text-zinc-900',
                          highlighted && 'font-semibold',
                        )}
                      >
                        {entry.summary}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer + Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 bg-zinc-100 px-4 py-3 text-xs">
          <span className="text-zinc-500">
            Read-only append-only log • Never logs passwords, session tokens, or secrets
          </span>

          <div className="flex items-center gap-3">
            <span className="font-semibold text-zinc-900">
              Showing {startItem}–{endItem} of {data.totalCount} events
            </span>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 bg-white px-2 text-xs"
                disabled={isLoading || data.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 bg-white px-2 text-xs"
                disabled={isLoading || data.page >= data.totalPages}
                onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
