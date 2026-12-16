import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PublicHeader } from './public-header';

export type PublicDetailSkeletonVariant = 'program' | 'news' | 'admin';

export interface PublicDetailSkeletonProps {
  variant: PublicDetailSkeletonVariant;
  schoolName?: string;
  statusLabel?: string;
}

function Bone({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-lg bg-[#E2E8F0]/80', className)} />;
}

function SoftBone({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-lg bg-[#F1F5F9]', className)} />;
}

function StatusPill({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-1.5 text-xs font-semibold text-[#040A38]"
    >
      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#040A38]" />
      <span>{label}</span>
    </div>
  );
}

export function PublicDetailSkeleton({
  variant,
  schoolName = 'Beyond AI University',
  statusLabel = 'Loading page...',
}: PublicDetailSkeletonProps) {
  if (variant === 'admin') {
    return (
      <div
        aria-busy="true"
        aria-label="Loading Staff CMS sign in"
        data-detail-skeleton="admin"
        className="flex min-h-screen flex-col items-center justify-center bg-[#F4F6FA] px-4 py-10 text-[#040A38] sm:px-8"
      >
        <div className="grid w-full max-w-[1040px] overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white shadow-xl shadow-[#040A38]/5 lg:min-h-[620px] lg:grid-cols-[46%_54%]">
          {/* Left Cosmic Editorial Split Panel Skeleton */}
          <div className="hidden flex-col justify-between bg-[#040A38] p-10 text-white lg:flex">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 animate-pulse rounded-full bg-white/20" />
              <div className="h-4 w-36 animate-pulse rounded bg-white/25" />
            </div>

            <div className="space-y-4">
              <div className="h-5 w-36 animate-pulse rounded-full bg-white/15" />
              <div className="space-y-2.5">
                <div className="h-8 w-full animate-pulse rounded-lg bg-white/25" />
                <div className="h-8 w-5/6 animate-pulse rounded-lg bg-white/25" />
                <div className="h-8 w-2/3 animate-pulse rounded-lg bg-white/20" />
              </div>
              <div className="space-y-2 pt-1">
                <div className="h-3.5 w-full animate-pulse rounded bg-white/15" />
                <div className="h-3.5 w-4/5 animate-pulse rounded bg-white/15" />
              </div>
            </div>

            <div className="h-3 w-56 animate-pulse rounded bg-white/15" />
          </div>

          {/* Right Clean Sign-In Panel Skeleton */}
          <div className="flex flex-col items-center justify-center bg-white px-7 py-10 sm:px-12 sm:py-12">
            <div className="flex w-full max-w-[380px] flex-col gap-6">
              <div>
                <StatusPill label={statusLabel} />
              </div>

              <div className="space-y-2">
                <Bone className="h-7 w-40" />
                <SoftBone className="h-4 w-64" />
              </div>

              <div className="flex flex-col gap-4">
                <div className="space-y-1.5">
                  <SoftBone className="h-3 w-20" />
                  <SoftBone className="h-11 w-full rounded-xl" />
                </div>
                <div className="space-y-1.5">
                  <SoftBone className="h-3 w-20" />
                  <SoftBone className="h-11 w-full rounded-xl" />
                </div>
                <Bone className="mt-1 h-11 w-full rounded-full bg-[#040A38]/20" />
              </div>

              <SoftBone className="mx-auto h-3 w-52" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      aria-busy="true"
      aria-label={variant === 'program' ? 'Loading program details' : 'Loading article details'}
      data-detail-skeleton={variant}
      className="flex min-h-screen flex-col bg-white text-[#040A38]"
    >
      {/* Keep the real navigation header live (no header loading flicker) */}
      <PublicHeader schoolName={schoolName} />

      {variant === 'program' ? (
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-5 py-8 lg:px-20 lg:py-12">
          {/* Back Pill + Compiling / Loading Indicator */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
            <SoftBone className="h-8 w-36 rounded-full" />
            <StatusPill label={statusLabel} />
          </div>

          {/* Editorial Header */}
          <div className="flex flex-col gap-3.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <Bone className="h-6 w-24 rounded-full bg-[#040A38]/20" />
              <SoftBone className="h-6 w-20 rounded-lg" />
              <SoftBone className="h-4 w-48" />
            </div>
            <Bone className="h-10 w-full max-w-2xl rounded-xl" />
            <SoftBone className="h-5 w-full max-w-xl" />
          </div>

          {/* Bento Artwork + Space Navy Cohort Card */}
          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(330px,0.95fr)]">
            <SoftBone className="h-[260px] w-full rounded-2xl border border-[#E2E8F0] sm:h-[340px]" />

            <div className="flex flex-col justify-between gap-5 rounded-2xl border border-[#040A38] bg-[#040A38] p-6">
              <div className="space-y-2.5">
                <div className="h-3 w-28 animate-pulse rounded bg-white/25" />
                <div className="h-6 w-48 animate-pulse rounded bg-white/30" />
              </div>

              <div className="divide-y divide-white/10">
                {[0, 1, 2, 3].map((row) => (
                  <div key={row} className="flex items-center justify-between py-2.5">
                    <div className="h-3 w-24 animate-pulse rounded bg-white/20" />
                    <div className="h-3.5 w-32 animate-pulse rounded bg-white/30" />
                  </div>
                ))}
              </div>

              <div className="h-11 w-full animate-pulse rounded-full bg-white/25" />
            </div>
          </div>

          {/* Bottom Curriculum + Reviews */}
          <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.65fr)_minmax(330px,0.95fr)]">
            <div className="space-y-4">
              <Bone className="h-6 w-52" />
              <SoftBone className="h-4 w-full" />
              <SoftBone className="h-4 w-11/12" />
              <SoftBone className="h-4 w-5/6" />
              <SoftBone className="h-4 w-full" />
              <SoftBone className="h-4 w-3/4" />
            </div>
            <div className="space-y-3 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5">
              <Bone className="h-4 w-36" />
              <SoftBone className="h-24 w-full rounded-xl bg-white" />
              <SoftBone className="h-24 w-full rounded-xl bg-white" />
            </div>
          </div>
        </main>
      ) : (
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-5 py-8 lg:px-20 lg:py-12">
          {/* Back Pill + Compiling / Loading Indicator */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <SoftBone className="h-8 w-44 rounded-full" />
            <StatusPill label={statusLabel} />
          </div>

          {/* Article Header */}
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <Bone className="h-6 w-20 rounded-full bg-[#040A38]/20" />
              <SoftBone className="h-6 w-28 rounded-lg" />
              <SoftBone className="h-4 w-40" />
            </div>
            <Bone className="h-10 w-full max-w-3xl rounded-xl" />
            <SoftBone className="h-5 w-full max-w-2xl" />

            {/* Soft-Sky Illustration Banner */}
            <div className="mt-2 h-[240px] w-full animate-pulse rounded-2xl border border-[#E2E8F0] bg-[#DDF0FF]/70 sm:h-[320px] lg:h-[360px]" />
          </div>

          {/* Two-Column Article + Space Navy Info Rail */}
          <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="space-y-4">
              <Bone className="h-6 w-56" />
              <SoftBone className="h-4 w-full" />
              <SoftBone className="h-4 w-11/12" />
              <SoftBone className="h-4 w-full" />
              <SoftBone className="h-4 w-5/6" />
              <SoftBone className="h-4 w-4/5" />
            </div>

            <div className="flex flex-col gap-4 rounded-2xl border border-[#040A38] bg-[#040A38] p-6">
              <div className="h-5 w-36 animate-pulse rounded bg-white/30" />
              <div className="divide-y divide-white/10">
                {[0, 1, 2, 3].map((row) => (
                  <div key={row} className="flex items-center justify-between py-2.5">
                    <div className="h-3 w-20 animate-pulse rounded bg-white/20" />
                    <div className="h-3.5 w-32 animate-pulse rounded bg-white/30" />
                  </div>
                ))}
              </div>
              <div className="mt-2 h-10 w-full animate-pulse rounded-full bg-white/25" />
            </div>
          </div>
        </main>
      )}
    </div>
  );
}
