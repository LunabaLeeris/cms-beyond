'use client';

import { HeroBackgroundCanvas } from '@/components/shared/hero-background-canvas';
import { cn } from '@/lib/utils';

export interface CampusStatItem {
  id?: string;
  value: string;
  label: string;
  description?: string | null;
}

export interface CampusStatsSectionProps {
  stats: CampusStatItem[];
  /** Optional simulated viewport for CMS responsive previews */
  previewViewport?: 'desktop' | 'tablet' | 'mobile';
}

export function CampusStatsSection({ stats, previewViewport }: CampusStatsSectionProps) {
  if (stats.length === 0) return null;

  const isMobile = previewViewport === 'mobile';
  const isTablet = previewViewport === 'tablet';
  const isDesktopPreview = previewViewport === 'desktop';

  const count = stats.length;
  const desktopColsClass =
    count === 1
      ? 'lg:grid-cols-1'
      : count === 2
        ? 'lg:grid-cols-2'
        : count === 3
          ? 'lg:grid-cols-3'
          : 'lg:grid-cols-4';

  const previewColsClass = isMobile
    ? 'grid-cols-1'
    : isTablet
      ? 'grid-cols-2'
      : isDesktopPreview
        ? count === 1
          ? 'grid-cols-1'
          : count === 2
            ? 'grid-cols-2'
            : count === 3
              ? 'grid-cols-3'
              : 'grid-cols-4'
        : cn('grid-cols-1 sm:grid-cols-2', desktopColsClass);

  const showVerticalDividers = previewViewport ? isDesktopPreview : true;

  return (
    <section
      data-section-key="STATS"
      className={cn(
        'relative overflow-hidden bg-[#040A38]',
        previewViewport ? (isMobile ? 'py-10' : 'py-14') : 'py-14 lg:py-16',
      )}
    >
      {/* Starry deep-space background banner */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/metrics-stars-bg.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
      />

      {/* Subtle readability tint */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[#040A38]/20"
      />

      {/* CSP-Safe subtle live flickering starfield layer */}
      <HeroBackgroundCanvas
        effect="STARFIELD"
        density={42}
        speed={40}
        opacity={70}
        tone="LIGHT"
      />

      <div
        className={cn(
          'relative z-10 mx-auto max-w-[1440px]',
          previewViewport ? (isMobile ? 'px-6' : 'px-10') : 'px-6 lg:px-20',
        )}
      >
        <div className={cn('grid', previewColsClass)}>
          {stats.map((stat, idx) => (
            <div
              key={stat.id ?? `${stat.label}-${idx}`}
              className={cn(
                'flex flex-col gap-2.5',
                previewViewport
                  ? isDesktopPreview
                    ? idx > 0
                      ? 'border-l border-white/15 pl-8 pr-6 last:pr-0'
                      : 'pr-8'
                    : idx > 0 && isMobile
                      ? 'border-t border-white/15 pt-6 mt-6'
                      : isTablet
                        ? 'p-4'
                        : ''
                  : cn(
                      'py-6 first:pt-0 last:pb-0 sm:py-4 lg:py-0',
                      idx > 0 && 'border-t border-white/15 sm:border-t-0',
                      showVerticalDividers &&
                        idx > 0 &&
                        'lg:border-l lg:border-white/15 lg:pl-8',
                      idx < stats.length - 1 && 'lg:pr-8',
                    ),
              )}
            >
              <span
                className={cn(
                  'font-bold tracking-[-0.025em] text-white',
                  isMobile
                    ? 'text-3xl leading-none'
                    : 'text-3xl leading-none sm:text-[40px] sm:leading-[1.1]',
                )}
              >
                {stat.value || '—'}
              </span>

              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#2ED45A]">
                {stat.label || 'Campus Metric'}
              </span>

              {stat.description?.trim() ? (
                <p className="max-w-[280px] text-[13px] leading-[1.6] text-slate-200/85">
                  {stat.description}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
