'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { SafeImage } from '@/components/shared/safe-image';
import { cn } from '@/lib/utils';
import {
  formatRatingLabel,
  parseProgramMetadata,
  type ProgramMetadata,
} from '@/modules/programs/metadata';

export interface ProgramCardData {
  slug: string;
  title: string;
  ageGroup: string;
  summary: string;
  duration: string | null;
  format: string | null;
  imageUrl: string | null;
  imageAlt: string | null;
  status?: 'DRAFT' | 'PUBLISHED';
  metadata?: ProgramMetadata | null;
}

export interface ProgramCardProps {
  program: ProgramCardData;
  isPreview?: boolean;
  isMobilePreview?: boolean;
}

export function ProgramCard({
  program,
  isPreview = false,
  isMobilePreview = false,
}: ProgramCardProps) {
  const meta = parseProgramMetadata(program.metadata);
  const isDark = meta.useDarkCard;
  const ratingLabel = formatRatingLabel(meta.rating, isMobilePreview ? null : meta.reviewCount);

  const metaParts = [
    program.duration?.trim(),
    !isMobilePreview ? program.format?.trim() : null,
  ].filter(Boolean);

  const footerLeftParts = [
    meta.mentorRatio?.trim(),
    !isMobilePreview ? meta.kitNote?.trim() : null,
  ].filter(Boolean);

  const enrollmentBadgeText = meta.enrollmentText?.trim()
    ? isMobilePreview
      ? meta.enrollmentText.split('•')[0]?.trim()
      : meta.enrollmentText.trim()
    : null;

  const visibleOutcomes = (meta.outcomes ?? []).slice(0, isMobilePreview ? 2 : 3);

  const ctaClasses = cn(
    'inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-colors',
    isDark
      ? 'bg-[#2ED45A] text-[#040A38] hover:bg-[#25BA4D]'
      : 'bg-[#040A38] text-white hover:bg-[#0B1554]',
  );

  return (
    <article
      className={cn(
        'group flex flex-col gap-4 rounded-[20px] border p-5 transition-all duration-200 sm:p-6',
        isDark
          ? 'border-white/15 bg-[#040A38] text-white shadow-lg shadow-[#040A38]/15'
          : 'border-[#E2E8F0] bg-white text-[#040A38] hover:border-[#CBD5E1] hover:shadow-md hover:shadow-[#040A38]/5',
      )}
    >
      {/* Thumbnail with floating Age & Live Enrollment badges */}
      <div className="relative overflow-hidden rounded-[14px]">
        <SafeImage
          src={program.imageUrl}
          alt={program.imageAlt || program.title}
          placeholderLabel="Program Artwork"
          className={cn(
            'w-full border-0',
            isMobilePreview ? 'h-[175px]' : 'h-[200px] sm:h-[224px]',
            isDark ? 'bg-[#0B1554]' : 'bg-[#040A38]',
          )}
        />

        <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-[#040A38] shadow-xs">
            {program.ageGroup}
          </span>

          {enrollmentBadgeText ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#040A38]/85 px-3 py-1 font-mono text-[10px] font-medium text-white backdrop-blur-xs">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#2ED45A]" />
              {enrollmentBadgeText}
            </span>
          ) : null}
        </div>
      </div>

      {/* Meta Row: Duration + Format + Satisfaction Rating */}
      {(metaParts.length > 0 || ratingLabel) ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={cn(
              'text-xs font-medium',
              isDark ? 'text-slate-300' : 'text-[#4B5563]',
            )}
          >
            {metaParts.join(' • ')}
          </span>

          {ratingLabel ? (
            <span
              className={cn(
                'inline-flex items-center rounded-lg px-2.5 py-1 font-mono text-[11px] font-bold',
                isDark
                  ? 'bg-[#0B1554] text-[#2ED45A]'
                  : 'bg-[#ECFDF5] text-[#14532D]',
              )}
            >
              {ratingLabel}
            </span>
          ) : null}
        </div>
      ) : null}

      {/* Title & Summary */}
      <div className="flex flex-1 flex-col gap-2">
        <h3
          className={cn(
            'font-bold tracking-[-0.015em]',
            isMobilePreview ? 'text-lg leading-6' : 'text-xl leading-7 sm:text-[22px]',
            isDark ? 'text-white' : 'text-[#040A38]',
          )}
        >
          {program.title}
        </h3>
        <p
          className={cn(
            'text-sm leading-6',
            isDark ? 'text-slate-300' : 'text-[#4B5563]',
          )}
        >
          {program.summary}
        </p>

        {/* What Kids Build Outcome Chips */}
        {visibleOutcomes.length > 0 ? (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {visibleOutcomes.map((chip) => (
              <span
                key={chip}
                className={cn(
                  'inline-flex items-center rounded-lg border px-2.5 py-1 text-[11px] font-medium',
                  isDark
                    ? 'border-white/15 bg-[#0B1554] text-slate-200'
                    : 'border-[#E2E8F0] bg-[#F4F6FA] text-[#040A38]',
                )}
              >
                {chip}
              </span>
            ))}
          </div>
        ) : null}
      </div>

      {/* Footer Row: Mentor Ratio / Kit Note + Explore Track CTA */}
      <div
        className={cn(
          'flex flex-wrap items-center justify-between gap-3 border-t pt-3.5',
          isDark ? 'border-white/15' : 'border-[#E2E8F0]',
        )}
      >
        <span
          className={cn(
            'font-mono text-[11px] font-medium',
            isDark ? 'text-slate-400' : 'text-[#4B5563]',
          )}
        >
          {footerLeftParts.length > 0
            ? footerLeftParts.join(' • ')
            : isPreview && program.status
              ? program.status
              : 'Small Mentor-Led Cohort'}
        </span>

        {isPreview ? (
          <span className={ctaClasses}>
            Explore Track
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        ) : (
          <Link
            href={`/programs/${program.slug}`}
            data-analytics-click="true"
            data-analytics-type="PROGRAM"
            data-analytics-slug={program.slug}
            data-analytics-path={`/programs/${program.slug}`}
            className={ctaClasses}
          >
            Explore Track
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>
    </article>
  );
}
