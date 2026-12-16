import { PublicHeader } from '@/modules/public/components/public-header';

export default function PublicPageLoading() {
  return (
    <div aria-busy="true" aria-label="Loading page" className="min-h-screen bg-white">
      {/* Keep the real navigation header live (no header skeleton flicker) */}
      <PublicHeader schoolName="Beyond AI University" />

      {/* Space Navy Hero Band Skeleton */}
      <div className="bg-[#040A38] py-20 lg:py-28">
        <div className="mx-auto max-w-[1440px] px-5 lg:px-20">
          <div className="max-w-2xl space-y-5">
            <div className="h-5 w-44 animate-pulse rounded-full bg-white/15" />
            <div className="space-y-3">
              <div className="h-11 w-full animate-pulse rounded-xl bg-white/20" />
              <div className="h-11 w-4/5 animate-pulse rounded-xl bg-white/20" />
            </div>
            <div className="h-5 w-5/6 animate-pulse rounded bg-white/10" />
            <div className="flex gap-3 pt-2">
              <div className="h-11 w-40 animate-pulse rounded-full bg-white/25" />
              <div className="h-11 w-44 animate-pulse rounded-full bg-white/10" />
            </div>
          </div>
        </div>
      </div>

      {/* Featured Programs Section Skeleton */}
      <div className="mx-auto max-w-[1440px] px-5 py-16 lg:px-20">
        <div className="mb-8 space-y-2">
          <div className="h-3 w-28 animate-pulse rounded bg-[#E2E8F0]" />
          <div className="h-8 w-72 animate-pulse rounded-lg bg-[#E2E8F0]" />
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          {[0, 1].map((card) => (
            <div
              key={card}
              className="flex flex-col gap-4 rounded-3xl border border-[#E2E8F0] bg-white p-5"
            >
              <div className="h-52 w-full animate-pulse rounded-2xl bg-[#F1F5F9]" />
              <div className="h-5 w-2/3 animate-pulse rounded bg-[#E2E8F0]" />
              <div className="h-4 w-full animate-pulse rounded bg-[#F1F5F9]" />
              <div className="flex items-center justify-between pt-2">
                <div className="flex gap-2">
                  <div className="h-6 w-20 animate-pulse rounded-full bg-[#F1F5F9]" />
                  <div className="h-6 w-24 animate-pulse rounded-full bg-[#F1F5F9]" />
                </div>
                <div className="h-9 w-32 animate-pulse rounded-full bg-[#040A38]/15" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
