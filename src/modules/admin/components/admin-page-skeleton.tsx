import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export type AdminSkeletonVariant =
  | 'overview'
  | 'sections'
  | 'table'
  | 'media'
  | 'settings'
  | 'users'
  | 'audit';

export interface AdminPageSkeletonProps {
  route?: string | null;
  statusLabel?: string;
}

export function resolveAdminSkeletonVariant(route?: string | null): AdminSkeletonVariant {
  if (!route || route === '/admin' || route.startsWith('/admin/analytics')) return 'overview';
  if (route.startsWith('/admin/sections')) return 'sections';
  if (route.startsWith('/admin/programs') || route.startsWith('/admin/news')) return 'table';
  if (route.startsWith('/admin/media')) return 'media';
  if (route.startsWith('/admin/settings')) return 'settings';
  if (route.startsWith('/admin/users')) return 'users';
  if (route.startsWith('/admin/audit')) return 'audit';
  return 'overview';
}

function Bone({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-lg bg-[#E2E8F0]/80', className)} />;
}

function SoftBone({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-lg bg-[#F1F5F9]', className)} />;
}

function StatusPill({ label }: { label: string }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#040A38] shadow-xs">
      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#040A38]" />
      <span>{label}</span>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Route-Specific Structural Skeletons                                        */
/* -------------------------------------------------------------------------- */

function OverviewSkeleton({ statusLabel }: { statusLabel: string }) {
  const barHeights = [24, 42, 32, 58, 48, 36, 66, 52, 82, 60, 44, 92, 68, 38];

  return (
    <div className="flex flex-col gap-5">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <StatusPill label={statusLabel} />
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-white p-1">
            <Bone className="h-7 w-14 rounded-full" />
            <Bone className="h-7 w-16 rounded-full bg-[#040A38]/15" />
            <Bone className="h-7 w-16 rounded-full" />
          </div>
          <Bone className="h-9 w-24 rounded-full bg-white border border-[#E2E8F0]" />
          <Bone className="h-9 w-28 rounded-full bg-white border border-[#E2E8F0]" />
        </div>
      </div>

      {/* Row 1: 4 KPI Cards (1st Featured Space Navy) */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex flex-col gap-2.5 rounded-2xl border border-[#040A38] bg-[#040A38] px-5 py-4">
          <div className="h-3 w-24 animate-pulse rounded bg-white/25" />
          <div className="h-8 w-16 animate-pulse rounded bg-white/30" />
          <div className="h-3 w-32 animate-pulse rounded bg-white/15" />
        </div>
        {[0, 1, 2].map((idx) => (
          <div
            key={idx}
            className="flex flex-col gap-2.5 rounded-2xl border border-[#E2E8F0] bg-white px-5 py-4"
          >
            <SoftBone className="h-3 w-28" />
            <Bone className="h-8 w-20" />
            <SoftBone className="h-3 w-36" />
          </div>
        ))}
      </div>

      {/* Row 2: Daily Traffic Chart + Landing Sections */}
      <div className="grid items-stretch gap-5 xl:grid-cols-[minmax(0,1.75fr)_minmax(300px,0.95fr)]">
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="space-y-1.5">
              <Bone className="h-4 w-44" />
              <SoftBone className="h-3 w-56" />
            </div>
            <div className="flex items-center gap-3">
              <SoftBone className="h-3 w-16" />
              <SoftBone className="h-3 w-20" />
            </div>
          </div>

          <div className="flex h-48 items-end justify-between gap-2 rounded-xl border border-[#F1F5F9] bg-[#F8FAFC] px-4 pb-4 pt-6">
            {barHeights.map((pct, i) => (
              <div key={i} className="flex flex-1 items-end justify-center gap-1">
                <div
                  className="w-2 animate-pulse rounded-t bg-[#040A38]/20"
                  style={{ height: `${pct}%` }}
                />
                <div
                  className="w-2 animate-pulse rounded-t bg-[#CBD5E1]"
                  style={{ height: `${Math.max(14, Math.round(pct * 0.55))}%` }}
                />
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <div className="flex justify-between">
              <SoftBone className="h-2.5 w-28" />
              <SoftBone className="h-2.5 w-32" />
            </div>
            <Bone className="h-2 w-full rounded-full" />
          </div>
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-5">
          <div className="flex items-center justify-between">
            <Bone className="h-4 w-32" />
            <SoftBone className="h-3 w-16" />
          </div>
          <div className="divide-y divide-[#F1F5F9]">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((row) => (
              <div key={row} className="flex items-center justify-between py-2.5">
                <SoftBone className="h-3.5 w-40" />
                <Bone className="h-5 w-9 rounded-full" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 3: Top Content Engagement + Recent Audit Activity */}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.75fr)_minmax(300px,0.95fr)]">
        <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
          <div className="flex items-center justify-between p-5">
            <Bone className="h-4 w-44" />
            <Bone className="h-7 w-40 rounded-full" />
          </div>
          <div className="border-y border-[#E2E8F0] bg-[#F8FAFC] px-5 py-2.5">
            <SoftBone className="h-3 w-full" />
          </div>
          <div className="divide-y divide-[#F1F5F9] px-5">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="flex items-center justify-between gap-4 py-3.5">
                <div className="space-y-1.5">
                  <Bone className="h-3.5 w-56" />
                  <SoftBone className="h-2.5 w-36" />
                </div>
                <div className="flex items-center gap-6">
                  <SoftBone className="h-5 w-16 rounded-full" />
                  <Bone className="h-3.5 w-8" />
                  <Bone className="h-3.5 w-8" />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-5">
          <div className="flex items-center justify-between">
            <Bone className="h-4 w-36" />
            <SoftBone className="h-3 w-14" />
          </div>
          <div className="divide-y divide-[#F1F5F9]">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="flex flex-col gap-1.5 py-3">
                <SoftBone className="h-4 w-24 rounded-full" />
                <Bone className="h-3.5 w-full" />
                <SoftBone className="h-2.5 w-44" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function SectionsSkeleton({ statusLabel }: { statusLabel: string }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <StatusPill label={statusLabel} />
        <div className="flex items-center gap-2">
          <Bone className="h-9 w-40 rounded-full" />
          <Bone className="h-9 w-32 rounded-full" />
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {[0, 1, 2, 3, 4, 5, 6].map((idx) => (
          <div
            key={idx}
            className="flex flex-wrap items-center gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs"
          >
            <SoftBone className="h-6 w-4 rounded" />
            <SoftBone className="h-7 w-7 rounded-lg" />
            <div className="min-w-[200px] flex-1 space-y-2">
              <div className="flex items-center gap-2">
                <Bone className="h-4 w-44" />
                <SoftBone className="h-4 w-20 rounded-full" />
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <SoftBone className="h-9 w-full rounded-xl" />
                <SoftBone className="h-9 w-full rounded-xl" />
              </div>
            </div>
            <Bone className="h-5 w-9 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

function ContentTableSkeleton({ statusLabel }: { statusLabel: string }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <StatusPill label={statusLabel} />
      </div>

      {/* Filter & Action Toolbar Card */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-3.5 shadow-xs">
        <SoftBone className="h-9 min-w-[220px] flex-1 rounded-xl" />
        <Bone className="h-9 w-56 rounded-full" />
        <SoftBone className="h-9 w-36 rounded-xl" />
        <Bone className="h-9 w-32 rounded-full bg-[#040A38]/20" />
      </div>

      {/* Full-Width Content Table Card */}
      <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs">
        <div className="grid grid-cols-[1fr_140px_110px_190px] gap-4 border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3">
          <SoftBone className="h-3 w-32" />
          <SoftBone className="h-3 w-20" />
          <SoftBone className="h-3 w-16" />
          <SoftBone className="ml-auto h-3 w-20" />
        </div>
        <div className="divide-y divide-[#F1F5F9]">
          {[0, 1, 2, 3, 4].map((row) => (
            <div
              key={row}
              className="grid grid-cols-[1fr_140px_110px_190px] items-center gap-4 px-5 py-3.5"
            >
              <div className="flex items-center gap-3.5">
                <Bone className="h-11 w-16 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <Bone className="h-4 w-56 max-w-full" />
                  <SoftBone className="h-3 w-36" />
                </div>
              </div>
              <SoftBone className="h-6 w-24 rounded-full" />
              <SoftBone className="h-6 w-20 rounded-full" />
              <div className="flex justify-end gap-1.5">
                <SoftBone className="h-8 w-8 rounded-lg" />
                <SoftBone className="h-8 w-16 rounded-lg" />
                <SoftBone className="h-8 w-12 rounded-lg" />
                <SoftBone className="h-8 w-10 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
        <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 py-2.5">
          <SoftBone className="h-3 w-64" />
        </div>
      </div>
    </div>
  );
}

function MediaSkeleton({ statusLabel }: { statusLabel: string }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <StatusPill label={statusLabel} />
        <div className="flex items-center gap-2.5">
          <Bone className="h-9 w-32 rounded-full" />
          <Bone className="h-9 w-32 rounded-full bg-[#040A38]/20" />
        </div>
      </div>

      {/* 3-Column Cloud Workspace */}
      <div className="grid items-start gap-5 xl:grid-cols-[230px_minmax(0,1fr)_320px]">
        {/* Left Folder Rail */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2 rounded-2xl border border-[#E2E8F0] bg-white p-3.5">
            <div className="flex items-center justify-between pb-1">
              <SoftBone className="h-3 w-16" />
              <SoftBone className="h-6 w-12 rounded-lg" />
            </div>
            <Bone className="h-9 w-full rounded-xl bg-[#040A38]/20" />
            {[0, 1, 2, 3].map((f) => (
              <SoftBone key={f} className="h-9 w-full rounded-xl" />
            ))}
          </div>
          <div className="flex flex-col gap-2.5 rounded-2xl border border-[#E2E8F0] bg-white p-4">
            <SoftBone className="h-3 w-24" />
            <Bone className="h-4 w-32" />
            <Bone className="h-2 w-full rounded-full" />
            <SoftBone className="h-3 w-40" />
            <SoftBone className="h-3 w-36" />
          </div>
        </div>

        {/* Center Browser */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3 rounded-2xl border border-[#E2E8F0] bg-white px-4 py-3">
            <Bone className="h-4 w-24" />
            <SoftBone className="h-9 flex-1 rounded-xl" />
            <Bone className="h-8 w-28 rounded-full" />
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-dashed border-[#CBD5E1] bg-white px-4 py-4">
            <div className="space-y-1.5">
              <Bone className="h-3.5 w-60" />
              <SoftBone className="h-3 w-72" />
            </div>
            <div className="flex gap-2">
              <SoftBone className="h-8 w-24 rounded-lg" />
              <Bone className="h-8 w-28 rounded-lg" />
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            {[0, 1, 2, 3, 4, 5].map((card) => (
              <div
                key={card}
                className="flex flex-col gap-2.5 rounded-2xl border border-[#E2E8F0] bg-white p-2.5"
              >
                <SoftBone className="h-[144px] w-full rounded-xl" />
                <Bone className="h-3.5 w-40" />
                <div className="flex justify-between">
                  <SoftBone className="h-3 w-24" />
                  <SoftBone className="h-3 w-20" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right File Details Inspector */}
        <div className="flex flex-col gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-4">
          <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-3">
            <Bone className="h-4 w-24" />
            <SoftBone className="h-5 w-16 rounded-full" />
          </div>
          <SoftBone className="h-[156px] w-full rounded-xl" />
          <div className="space-y-2.5">
            {[0, 1, 2, 3, 4].map((row) => (
              <div key={row} className="flex justify-between border-b border-[#F1F5F9] pb-1.5">
                <SoftBone className="h-3 w-16" />
                <Bone className="h-3 w-28" />
              </div>
            ))}
          </div>
          <SoftBone className="h-9 w-full rounded-xl" />
          <Bone className="h-9 w-full rounded-full bg-[#040A38]/20" />
        </div>
      </div>
    </div>
  );
}

function SettingsSkeleton({ statusLabel }: { statusLabel: string }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <Bone className="h-8 w-40 rounded-full bg-[#040A38]/20" />
          <SoftBone className="h-8 w-32 rounded-full" />
          <SoftBone className="h-8 w-32 rounded-full" />
          <SoftBone className="h-8 w-20 rounded-full" />
        </div>
        <StatusPill label={statusLabel} />
      </div>

      <div className="flex flex-col gap-5 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
        <div className="space-y-1.5 border-b border-[#F1F5F9] pb-4">
          <Bone className="h-5 w-60" />
          <SoftBone className="h-3 w-80" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1, 2, 3].map((field) => (
            <div key={field} className="space-y-2">
              <SoftBone className="h-3 w-28" />
              <SoftBone className="h-10 w-full rounded-xl" />
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3">
          <Bone className="h-4 w-44" />
          <div className="grid gap-3 sm:grid-cols-2">
            <Bone className="h-10 w-full rounded-xl bg-white" />
            <Bone className="h-10 w-full rounded-xl bg-white" />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between rounded-2xl border border-[#E2E8F0] bg-white px-5 py-3.5">
        <SoftBone className="h-3.5 w-72" />
        <div className="flex gap-2">
          <SoftBone className="h-9 w-24 rounded-full" />
          <Bone className="h-9 w-40 rounded-full" />
        </div>
      </div>
    </div>
  );
}

function UsersSkeleton({ statusLabel }: { statusLabel: string }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <StatusPill label={statusLabel} />
        <Bone className="h-9 w-36 rounded-full bg-[#040A38]/20" />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="flex flex-col gap-2 rounded-2xl border border-[#E2E8F0] bg-white px-5 py-4"
          >
            <SoftBone className="h-3 w-24" />
            <Bone className="h-7 w-14" />
            <SoftBone className="h-3 w-32" />
          </div>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs">
        <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3">
          <SoftBone className="h-3 w-full" />
        </div>
        <div className="divide-y divide-[#F1F5F9]">
          {[0, 1, 2, 3].map((row) => (
            <div key={row} className="flex items-center justify-between gap-4 px-5 py-4">
              <div className="flex items-center gap-3">
                <Bone className="h-9 w-9 rounded-full" />
                <div className="space-y-1.5">
                  <Bone className="h-4 w-36" />
                  <SoftBone className="h-3 w-48" />
                </div>
              </div>
              <div className="flex items-center gap-3">
                <SoftBone className="h-6 w-20 rounded-full" />
                <SoftBone className="h-6 w-16 rounded-full" />
                <SoftBone className="h-8 w-24 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function AuditSkeleton({ statusLabel }: { statusLabel: string }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <StatusPill label={statusLabel} />
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-3.5 shadow-xs">
        <SoftBone className="h-9 min-w-[220px] flex-1 rounded-xl" />
        <SoftBone className="h-9 w-40 rounded-xl" />
        <SoftBone className="h-9 w-36 rounded-xl" />
        <Bone className="h-9 w-28 rounded-full" />
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs">
        <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3">
          <SoftBone className="h-3 w-full" />
        </div>
        <div className="divide-y divide-[#F1F5F9]">
          {[0, 1, 2, 3, 4, 5].map((row) => (
            <div key={row} className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5">
              <div className="flex items-center gap-3">
                <SoftBone className="h-3 w-28" />
                <Bone className="h-5 w-28 rounded-full" />
              </div>
              <Bone className="h-3.5 flex-1 min-w-[200px]" />
              <SoftBone className="h-3 w-36" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Main Route-Aware AdminPageSkeleton                                         */
/* -------------------------------------------------------------------------- */

export function AdminPageSkeleton({
  route = null,
  statusLabel = 'Loading tab...',
}: AdminPageSkeletonProps) {
  const variant = resolveAdminSkeletonVariant(route);

  return (
    <div aria-busy="true" aria-label="Loading page" data-skeleton-variant={variant}>
      {variant === 'overview' ? <OverviewSkeleton statusLabel={statusLabel} /> : null}
      {variant === 'sections' ? <SectionsSkeleton statusLabel={statusLabel} /> : null}
      {variant === 'table' ? <ContentTableSkeleton statusLabel={statusLabel} /> : null}
      {variant === 'media' ? <MediaSkeleton statusLabel={statusLabel} /> : null}
      {variant === 'settings' ? <SettingsSkeleton statusLabel={statusLabel} /> : null}
      {variant === 'users' ? <UsersSkeleton statusLabel={statusLabel} /> : null}
      {variant === 'audit' ? <AuditSkeleton statusLabel={statusLabel} /> : null}
    </div>
  );
}
