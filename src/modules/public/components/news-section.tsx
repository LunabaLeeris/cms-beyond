'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { isSafeUrl } from '@/lib/validation/url';
import type { PublicNewsDTO } from '@/modules/public/dal';

export interface NewsSectionProps {
  heading: string;
  subtitle: string;
  news: PublicNewsDTO[];
  /** Optional simulated viewport for CMS responsive previews */
  previewViewport?: 'desktop' | 'tablet' | 'mobile';
}

const NEWS_FILTERS = [
  { key: 'ALL', label: 'All' },
  { key: 'NEWS', label: 'News' },
  { key: 'EVENT', label: 'Event' },
  { key: 'ANNOUNCEMENT', label: 'Announcement' },
] as const;

function formatKickerDate(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
    .format(date)
    .toUpperCase();
}

function formatKickerType(type: PublicNewsDTO['type']): string {
  if (type === 'ANNOUNCEMENT') return 'ANNOUNCEMENT';
  return type;
}

export function NewsSection({
  heading,
  subtitle,
  news,
  previewViewport,
}: NewsSectionProps) {
  const [selectedType, setSelectedType] = React.useState<string>('ALL');
  const [activeIndex, setActiveIndex] = React.useState<number>(0);
  const [detectedViewport, setDetectedViewport] = React.useState<'mobile' | 'tablet' | 'desktop'>(
    'desktop',
  );

  React.useEffect(() => {
    if (previewViewport) return;
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;

    const lgQuery = window.matchMedia('(min-width: 1024px)');
    const smQuery = window.matchMedia('(min-width: 640px)');

    function syncViewport() {
      if (lgQuery.matches) {
        setDetectedViewport('desktop');
      } else if (smQuery.matches) {
        setDetectedViewport('tablet');
      } else {
        setDetectedViewport('mobile');
      }
    }

    syncViewport();
    lgQuery.addEventListener?.('change', syncViewport);
    smQuery.addEventListener?.('change', syncViewport);
    return () => {
      lgQuery.removeEventListener?.('change', syncViewport);
      smQuery.removeEventListener?.('change', syncViewport);
    };
  }, [previewViewport]);

  const isPreview = Boolean(previewViewport);
  const activeViewport = previewViewport ?? detectedViewport;
  const isMobilePreview = previewViewport === 'mobile';
  const isDesktopPreview = previewViewport === 'desktop';

  const filteredNews = React.useMemo(() => {
    if (selectedType === 'ALL') return news;
    return news.filter((item) => item.type === selectedType);
  }, [news, selectedType]);

  const itemCount = filteredNews.length;

  // Slide width percentage per viewport so 1 or 2 items fill cleanly and 3+ items scroll flush to the last panel
  const slidePct = React.useMemo(() => {
    if (itemCount <= 1) return 100;
    if (activeViewport === 'mobile') return 100;
    if (itemCount === 2) return 50;
    return activeViewport === 'tablet' ? 55 : 42;
  }, [activeViewport, itemCount]);

  // Maximum translateX percentage so the right edge of the last panel sits flush with the control rail (zero white gap)
  const maxOffsetPct = Math.max(0, itemCount * slidePct - 100);
  const maxIndex = slidePct > 0 ? Math.max(0, Math.ceil(maxOffsetPct / slidePct)) : 0;

  React.useEffect(() => {
    setActiveIndex(0);
  }, [selectedType, itemCount, activeViewport]);

  const clampedIndex = Math.min(activeIndex, maxIndex);
  const offsetPct = Math.min(clampedIndex * slidePct, maxOffsetPct);

  const canGoPrev = clampedIndex > 0;
  const canGoNext = clampedIndex < maxIndex;

  function handlePrev() {
    setActiveIndex((prev) => Math.max(0, prev - 1));
  }

  function handleNext() {
    setActiveIndex((prev) => Math.min(maxIndex, prev + 1));
  }

  const totalStops = itemCount > 0 ? maxIndex + 1 : 0;
  const counterLabel =
    totalStops > 0
      ? `${String(clampedIndex + 1).padStart(2, '0')} / ${String(totalStops).padStart(2, '0')}`
      : '00 / 00';

  const slideWidthClass = React.useMemo(() => {
    if (itemCount <= 1) return 'w-full';
    if (previewViewport) {
      if (previewViewport === 'mobile') return 'w-full';
      if (itemCount === 2) return 'w-1/2';
      return previewViewport === 'tablet' ? 'w-[55%]' : 'w-[42%]';
    }
    if (itemCount === 2) return 'w-full sm:w-1/2';
    return 'w-full sm:w-[55%] lg:w-[42%]';
  }, [itemCount, previewViewport]);

  return (
    <section
      id="news"
      data-section-key="NEWS"
      className="bg-white pt-16 lg:pt-20"
    >
      {/* Section Header + Category Filter Pills */}
      <div
        className={cn(
          'mx-auto flex max-w-[1440px] flex-col justify-between gap-6 pb-8 lg:flex-row lg:items-end',
          previewViewport ? (isMobilePreview ? 'px-5' : 'px-10') : 'px-5 lg:px-20',
        )}
      >
        <div className="max-w-2xl space-y-2">
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#14532D]">
            Campus Dispatch
          </span>
          <h2 className="text-3xl font-bold tracking-[-0.025em] text-[#040A38] sm:text-[36px] sm:leading-[1.15]">
            {heading}
          </h2>
          <p className="text-[15px] leading-6 text-[#4B5563] sm:text-base">{subtitle}</p>
        </div>

        <div
          role="group"
          aria-label="Filter campus updates by category"
          className="flex flex-wrap gap-2"
        >
          {NEWS_FILTERS.map((filter) => {
            const isActive = selectedType === filter.key;
            return (
              <button
                key={filter.key}
                type="button"
                aria-pressed={isActive}
                onClick={() => setSelectedType(filter.key)}
                className={cn(
                  'rounded-full px-4 py-2 text-xs font-semibold transition-colors',
                  isActive
                    ? 'bg-[#040A38] text-white'
                    : 'border border-[#E2E8F0] bg-[#F4F6FA] text-[#040A38] hover:border-[#CBD5E1] hover:bg-slate-200/60',
                )}
              >
                {filter.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Full-Width Architectural Horizontal Split-Band Carousel */}
      {filteredNews.length === 0 ? (
        <div className="border-y border-[#040A38]/55 bg-[#F4F6FA] px-5 py-14 text-center text-sm text-[#4B5563]">
          No published updates in this category yet.
        </div>
      ) : (
        <div className="relative border-y border-[#040A38]/55 bg-white">
          {/* Full-bleed soft-sky top band backdrop so ultrawide viewports stay seamless edge-to-edge */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[270px] border-b border-[#040A38]/55 bg-[#DDF0FF] sm:h-[300px]"
          />

          <div className="relative mx-auto flex max-w-[1440px] border-l border-[#040A38]/55">
            {/* Horizontally Sliding Split-Band Track */}
            <div className="min-w-0 flex-1 overflow-hidden">
              <div
                data-carousel-track="true"
                data-active-index={clampedIndex}
                data-offset-pct={offsetPct}
                className="flex transition-transform duration-300 ease-out"
                style={{
                  transform: `translateX(-${offsetPct}%)`,
                }}
              >
                {filteredNews.map((item) => {
                  const kickerDate = formatKickerDate(item.eventDate ?? item.publishedAt);
                  const kickerText = [formatKickerType(item.type), kickerDate]
                    .filter(Boolean)
                    .join('  •  ');
                  const validImg =
                    item.imageUrl && isSafeUrl(item.imageUrl) && !item.imageUrl.startsWith('#')
                      ? item.imageUrl
                      : null;

                  return (
                    <article
                      key={item.id}
                      className={cn(
                        'flex shrink-0 flex-col border-r border-[#040A38]/55 bg-white last:border-r-0',
                        slideWidthClass,
                      )}
                    >
                      {/* Top Soft-Sky Illustration Band */}
                      <div className="flex h-[270px] flex-col justify-between border-b border-[#040A38]/55 bg-[#DDF0FF] px-7 pb-5 pt-6 sm:h-[300px] sm:px-8">
                        <div className="flex flex-1 items-center justify-center overflow-hidden">
                          {validImg ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={validImg}
                              alt={item.imageAlt ?? item.title}
                              className="max-h-[195px] w-full object-contain"
                            />
                          ) : (
                            <span className="rounded-full border border-[#040A38]/20 bg-white/80 px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#040A38]">
                              {item.type}
                            </span>
                          )}
                        </div>

                        <span className="pt-2 text-lg font-medium tracking-[0.03em] text-[#040A38] sm:text-[21px]">
                          {kickerText}
                        </span>
                      </div>

                      {/* Bottom Pure White Reading Panel */}
                      <div className="flex flex-1 flex-col justify-between gap-5 bg-white px-7 py-7 sm:px-8 sm:py-8">
                        <div className="space-y-3">
                          <h3 className="text-[15px] font-bold uppercase leading-[1.4] tracking-[0.02em] text-[#040A38]">
                            {item.title}
                          </h3>
                          <p className="text-sm leading-[1.65] text-[#4B5563]">{item.excerpt}</p>
                        </div>

                        <div className="space-y-2 pt-2">
                          {item.eventLocation ? (
                            <p className="font-mono text-[11px] font-medium text-[#4B5563]">
                              {item.eventLocation}
                            </p>
                          ) : null}

                          {isPreview ? (
                            <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#040A38]">
                              Read article
                              <ArrowRight className="h-3.5 w-3.5" />
                            </span>
                          ) : (
                            <Link
                              href={`/news/${item.slug}`}
                              data-analytics-click="true"
                              data-analytics-type="NEWS"
                              data-analytics-slug={item.slug}
                              data-analytics-path={`/news/${item.slug}`}
                              className="group inline-flex items-center gap-1.5 text-[13px] font-bold text-[#040A38] transition-colors hover:text-[#14532D]"
                            >
                              Read article
                              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                            </Link>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>

            {/* Right Architectural Control Rail (Desktop) */}
            <div
              className={cn(
                'w-[144px] shrink-0 flex-col border-l border-[#040A38]/55 bg-white',
                previewViewport
                  ? isDesktopPreview
                    ? 'flex'
                    : 'hidden'
                  : 'hidden lg:flex',
              )}
            >
              <div
                aria-hidden="true"
                className="h-[270px] border-b border-[#040A38]/55 bg-[#DDF0FF] sm:h-[300px]"
              />
              <div className="flex flex-1 flex-col items-center justify-start gap-3 px-4 pt-8">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    aria-label="Previous update"
                    disabled={!canGoPrev}
                    onClick={handlePrev}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#2ED45A] text-[#040A38] transition-colors hover:bg-[#25BA4D] disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <ArrowLeft className="h-4 w-4 stroke-[2.5]" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next update"
                    disabled={!canGoNext}
                    onClick={handleNext}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#2ED45A] text-[#040A38] transition-colors hover:bg-[#25BA4D] disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <ArrowRight className="h-4 w-4 stroke-[2.5]" />
                  </button>
                </div>
                <span className="font-mono text-[11px] font-bold text-[#4B5563]">
                  {counterLabel}
                </span>
              </div>
            </div>
          </div>

          {/* Mobile / Tablet Bottom Control Bar */}
          <div
            className={cn(
              'items-center justify-between border-t border-[#040A38]/55 bg-white px-5 py-4',
              previewViewport
                ? isDesktopPreview
                  ? 'hidden'
                  : 'flex'
                : 'flex lg:hidden',
            )}
          >
            <span className="font-mono text-xs font-bold text-[#4B5563]">{counterLabel}</span>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                aria-label="Previous update mobile"
                disabled={!canGoPrev}
                onClick={handlePrev}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#2ED45A] text-[#040A38] transition-colors hover:bg-[#25BA4D] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ArrowLeft className="h-4 w-4 stroke-[2.5]" />
              </button>
              <button
                type="button"
                aria-label="Next update mobile"
                disabled={!canGoNext}
                onClick={handleNext}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#2ED45A] text-[#040A38] transition-colors hover:bg-[#25BA4D] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ArrowRight className="h-4 w-4 stroke-[2.5]" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
