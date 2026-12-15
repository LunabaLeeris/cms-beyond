import { Loader2 } from 'lucide-react';

export interface AdminPageSkeletonProps {
  statusLabel?: string;
}

export function AdminPageSkeleton({ statusLabel = 'Loading tab...' }: AdminPageSkeletonProps) {
  return (
    <div aria-busy="true" aria-label="Loading page" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-zinc-400 bg-zinc-100 px-3 py-1 text-xs font-semibold text-zinc-800">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-zinc-900" />
          <span>{statusLabel}</span>
        </div>
        <div className="h-9 w-36 animate-pulse rounded-md bg-zinc-200" />
      </div>

      <div className="grid animate-pulse gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="h-24 rounded-xl border border-zinc-200 bg-zinc-100" />
        <div className="h-24 rounded-xl border border-zinc-200 bg-zinc-100" />
        <div className="h-24 rounded-xl border border-zinc-200 bg-zinc-100" />
        <div className="h-24 rounded-xl border border-zinc-200 bg-zinc-100" />
      </div>
      <div className="h-72 animate-pulse rounded-xl border border-zinc-200 bg-zinc-100" />
    </div>
  );
}
