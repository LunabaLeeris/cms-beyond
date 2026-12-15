import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { SafeImage } from '@/components/shared/safe-image';
import { SafeMarkdown } from '@/components/shared/safe-markdown';
import { cn } from '@/lib/utils';
import { isSafeUrl } from '@/lib/validation/url';
import {
  formatRatingLabel,
  parseProgramMetadata,
  type ProgramMetadata,
} from '@/modules/programs/metadata';
import type { PublicProgramDTO, PublicSiteSettingsDTO } from '@/modules/public/dal';
import { PublicFooter } from './public-footer';
import { PublicHeader } from './public-header';

export interface ProgramDetailContent {
  slug: string;
  title: string;
  ageGroup: string;
  summary: string;
  bodyMarkdown: string;
  duration: string | null;
  format: string | null;
  imageUrl: string | null;
  imageAlt: string | null;
  status?: 'DRAFT' | 'PUBLISHED';
  metadata?: ProgramMetadata | null;
}

export interface ProgramDetailViewProps {
  program: ProgramDetailContent;
  settings: PublicSiteSettingsDTO;
  relatedPrograms: PublicProgramDTO[];
  /** Used inside CMS ResponsivePreviewModal to control responsive layout explicitly */
  previewViewport?: 'desktop' | 'tablet' | 'mobile';
}

function renderStars(rating: number): string {
  const full = Math.max(1, Math.min(5, Math.round(rating)));
  return `${'★'.repeat(full)}${'☆'.repeat(5 - full)}  ${rating.toFixed(1)}`;
}

export function ProgramDetailContentBody({
  program,
  contactEmail,
  admissionsCtaUrl,
  relatedPrograms,
  previewViewport,
}: {
  program: ProgramDetailContent;
  contactEmail: string;
  admissionsCtaUrl: string;
  relatedPrograms: PublicProgramDTO[];
  previewViewport?: 'desktop' | 'tablet' | 'mobile';
}) {
  const meta = parseProgramMetadata(program.metadata);
  const isPreview = Boolean(previewViewport);
  const isMobile = previewViewport === 'mobile';
  const isDesktopPreview = previewViewport === 'desktop';

  const ratingLabel = formatRatingLabel(meta.rating, meta.reviewCount);
  const inlineMetaParts = [
    meta.enrollmentText?.trim(),
    program.duration?.trim(),
    program.format?.trim(),
  ].filter(Boolean);

  const safeAdmissionsHref =
    admissionsCtaUrl && isSafeUrl(admissionsCtaUrl) ? admissionsCtaUrl : '/#admissions';

  const cohortFacts = [
    { label: 'Schedule', value: program.duration?.trim() || 'Flexible Cohort' },
    { label: 'Format', value: program.format?.trim() || 'On-Campus Studio' },
    { label: 'Mentor Ratio', value: meta.mentorRatio?.trim() || '12:1 Working Engineers' },
    { label: 'Take-Home Kit', value: meta.kitNote?.trim() || 'Included Starter Kit' },
  ];

  const bentoGridClass = previewViewport
    ? isDesktopPreview
      ? 'grid-cols-[minmax(0,1.65fr)_minmax(310px,0.95fr)] gap-6'
      : 'grid-cols-1 gap-5'
    : 'grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(330px,0.95fr)]';

  const bottomGridClass = previewViewport
    ? isDesktopPreview
      ? 'grid-cols-[minmax(0,1.65fr)_minmax(310px,0.95fr)] gap-10'
      : 'grid-cols-1 gap-8'
    : 'grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.65fr)_minmax(330px,0.95fr)]';

  return (
    <div
      className={cn(
        'mx-auto w-full max-w-[1440px]',
        previewViewport ? (isMobile ? 'px-4 py-6' : 'px-8 py-8') : 'px-5 py-8 lg:px-20 lg:py-12',
      )}
    >
      {/* Breadcrumb / Back Link */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        {isPreview ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F4F6FA] px-3.5 py-1.5 text-xs font-semibold text-[#040A38]">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Programs
          </span>
        ) : (
          <Link
            href="/#programs"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F4F6FA] px-3.5 py-1.5 text-xs font-semibold text-[#040A38] transition-colors hover:border-[#CBD5E1] hover:bg-slate-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Programs
          </Link>
        )}

        <span className="font-mono text-[11px] font-medium text-[#4B5563]">
          /programs/{program.slug || 'program-slug'}
        </span>
      </div>

      {/* Pure White Editorial Header (Variant B: Brilliant Studio Bento) */}
      <div className="flex flex-col gap-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center rounded-full bg-[#040A38] px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-white">
            {program.ageGroup}
          </span>
          {ratingLabel ? (
            <span className="inline-flex items-center rounded-lg bg-[#ECFDF5] px-2.5 py-1 font-mono text-xs font-bold text-[#14532D]">
              {ratingLabel}
            </span>
          ) : null}
          {isPreview && program.status ? (
            <span className="inline-flex items-center rounded-full border border-[#CBD5E1] bg-white px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#4B5563]">
              {program.status}
            </span>
          ) : null}
          {inlineMetaParts.length > 0 ? (
            <span className="text-xs font-medium text-[#4B5563]">
              {inlineMetaParts.join('  •  ')}
            </span>
          ) : null}
        </div>

        <h1
          className={cn(
            'max-w-4xl font-bold tracking-[-0.025em] text-[#040A38]',
            previewViewport
              ? isMobile
                ? 'text-2xl leading-8'
                : 'text-4xl leading-[1.14]'
              : 'text-3xl leading-[1.16] sm:text-[42px] sm:leading-[1.14]',
          )}
        >
          {program.title.trim() || 'Untitled Program Track'}
        </h1>

        <p className="max-w-3xl text-base leading-7 text-[#4B5563]">
          {program.summary.trim() || 'Add a summary to describe what young learners build in this track.'}
        </p>
      </div>

      {/* Visual + Space Navy Enrollment Bento Row */}
      <div className={cn('mt-8 grid items-stretch', bentoGridClass)}>
        <SafeImage
          src={program.imageUrl}
          alt={program.imageAlt || program.title}
          placeholderLabel="Program Feature Artwork"
          className={cn(
            'w-full rounded-2xl border border-[#E2E8F0] bg-[#040A38]',
            previewViewport
              ? isMobile
                ? 'h-[210px]'
                : 'h-[340px]'
              : 'h-[230px] sm:h-[340px] lg:h-[380px]',
          )}
        />

        {/* Deep Space Navy Studio Cohort Card */}
        <aside className="flex flex-col justify-between gap-6 rounded-2xl bg-[#040A38] p-6 text-white sm:p-7">
          <div className="flex flex-col gap-4">
            {meta.enrollmentText?.trim() ? (
              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-[#0B1554] px-3 py-1 font-mono text-[11px] font-medium text-white">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#2ED45A]" />
                {meta.enrollmentText}
              </span>
            ) : (
              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-[#0B1554] px-3 py-1 font-mono text-[11px] font-medium text-white">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#2ED45A]" />
                Open for Registration
              </span>
            )}

            <h2 className="text-xl font-bold tracking-[-0.015em] text-white">
              {meta.cohortTitle?.trim() || 'Spring 2026 Studio Cohort'}
            </h2>

            <dl className="space-y-2.5 text-xs">
              {cohortFacts.map((fact) => (
                <div
                  key={fact.label}
                  className="flex items-center justify-between gap-3 border-b border-white/10 pb-2.5 last:border-b-0 last:pb-0"
                >
                  <dt className="text-slate-400">{fact.label}</dt>
                  <dd className="text-right font-semibold text-white">{fact.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="flex flex-col gap-2">
            {isPreview ? (
              <span className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#2ED45A] px-5 text-sm font-bold text-[#040A38]">
                Request Admissions Info
                <ArrowRight className="h-4 w-4" />
              </span>
            ) : (
              <Link
                href={safeAdmissionsHref}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#2ED45A] px-5 text-sm font-bold text-[#040A38] transition-colors hover:bg-[#25BA4D]"
              >
                Request Admissions Info
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
            <p className="text-center font-mono text-[10px] text-slate-400">
              Questions? {contactEmail}
            </p>
          </div>
        </aside>
      </div>

      {/* Bottom Split: Safe Markdown Curriculum (Left) + Family Voices & Related Tracks (Right) */}
      <div className={cn('mt-10 grid items-start', bottomGridClass)}>
        <div className="min-w-0 space-y-6">
          {meta.outcomes.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[#4B5563]">
                Key Outcomes:
              </span>
              {meta.outcomes.map((chip) => (
                <span
                  key={chip}
                  className="inline-flex items-center rounded-lg border border-[#E2E8F0] bg-[#F4F6FA] px-3 py-1 text-xs font-semibold text-[#040A38]"
                >
                  {chip}
                </span>
              ))}
            </div>
          ) : null}

          <article className="min-w-0">
            {program.bodyMarkdown.trim() ? (
              <SafeMarkdown content={program.bodyMarkdown} />
            ) : (
              <p className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F4F6FA] p-6 text-sm text-[#4B5563]">
                Add Safe Markdown curriculum content to preview the detailed studio syllabus here.
              </p>
            )}
          </article>
        </div>

        {/* Right Column: Family Voices */}
        {meta.testimonials.length > 0 ? (
          <aside className="flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold tracking-tight text-[#040A38]">Family Voices</h2>
              {typeof meta.rating === 'number' ? (
                <span className="font-mono text-xs font-bold text-[#14532D]">
                  ★ {meta.rating.toFixed(1)} / 5.0
                </span>
              ) : null}
            </div>

            <div className="flex flex-col gap-3">
              {meta.testimonials.map((t, idx) => (
                <blockquote
                  key={`${t.author}-${idx}`}
                  className="flex flex-col gap-2 rounded-xl border border-[#E2E8F0] border-l-[3px] border-l-[#2ED45A] bg-[#F4F6FA] p-4"
                >
                  <span className="font-mono text-[11px] font-bold text-[#14532D]">
                    {renderStars(t.rating ?? 5)}
                  </span>
                  <p className="text-[13px] font-medium leading-5 text-[#040A38]">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                  <footer className="text-[11px] text-[#4B5563]">{t.author}</footer>
                </blockquote>
              ))}
            </div>
          </aside>
        ) : null}
      </div>

      {/* Full-Width Bottom Showcase: Explore More Tracks (Up to 3 Cards + Right "See more" Arrow Tile) */}
      {relatedPrograms.length > 0 ? (
        <section
          aria-labelledby="explore-more-tracks-heading"
          className="mt-14 border-t border-[#E2E8F0] pt-12"
        >
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#14532D]">
                Continue Exploring
              </span>
              <h2
                id="explore-more-tracks-heading"
                className="mt-1 text-2xl font-bold tracking-[-0.02em] text-[#040A38]"
              >
                Explore More Tracks
              </h2>
            </div>
          </div>

          <div
            className={cn(
              'grid items-stretch gap-5',
              previewViewport
                ? isDesktopPreview
                  ? 'grid-cols-[repeat(3,minmax(0,1fr))_auto]'
                  : isMobile
                    ? 'grid-cols-1'
                    : 'grid-cols-2'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-[repeat(3,minmax(0,1fr))_auto]',
            )}
          >
            {relatedPrograms.slice(0, 3).map((rel) => {
              const relMeta = parseProgramMetadata(rel.metadata);
              const relRating = formatRatingLabel(relMeta.rating);
              return (
                <Link
                  key={rel.id}
                  href={`/programs/${rel.slug}`}
                  data-analytics-click="true"
                  data-analytics-type="PROGRAM"
                  data-analytics-slug={rel.slug}
                  data-analytics-path={`/programs/${rel.slug}`}
                  className="group flex flex-col gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 transition-all duration-200 hover:border-[#040A38]/40 hover:shadow-md hover:shadow-[#040A38]/5"
                >
                  <div className="relative overflow-hidden rounded-xl">
                    <SafeImage
                      src={rel.imageUrl}
                      alt={rel.imageAlt ?? rel.title}
                      placeholderLabel="Track Artwork"
                      className="h-[152px] w-full border-0 bg-[#040A38]"
                    />
                    <div className="pointer-events-none absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-1.5">
                      <span className="inline-flex items-center rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-bold text-[#040A38]">
                        {rel.ageGroup}
                      </span>
                      {relRating ? (
                        <span className="inline-flex items-center rounded-full bg-[#040A38]/85 px-2 py-0.5 font-mono text-[10px] font-bold text-[#2ED45A]">
                          {relRating}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col gap-1.5">
                    {rel.duration ? (
                      <span className="text-[11px] font-medium text-[#4B5563]">{rel.duration}</span>
                    ) : null}
                    <h3 className="text-base font-bold leading-snug tracking-tight text-[#040A38] group-hover:text-[#0B1554]">
                      {rel.title}
                    </h3>
                    <p className="line-clamp-2 text-xs leading-5 text-[#4B5563]">{rel.summary}</p>
                  </div>

                  <span className="inline-flex items-center gap-1 pt-1 text-xs font-bold text-[#040A38] group-hover:text-[#14532D]">
                    Explore Track
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              );
            })}

            {/* Minimal right-side "See more" link with plain dark arrow */}
            <Link
              href="/#programs"
              className="inline-flex items-center justify-center gap-1.5 self-center px-3 py-2 text-[#040A38] transition-transform duration-200 hover:translate-x-1 lg:flex-col"
            >
              <ArrowRight className="h-6 w-6 text-[#040A38]" />
              <span className="whitespace-nowrap text-sm font-semibold tracking-tight text-[#040A38]">
                See more
              </span>
            </Link>
          </div>
        </section>
      ) : null}
    </div>
  );
}

export function ProgramDetailView({
  program,
  settings,
  relatedPrograms,
  previewViewport,
}: ProgramDetailViewProps) {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[#040A38]">
      <PublicHeader schoolName={settings.schoolName} />

      <main className="flex-1">
        <ProgramDetailContentBody
          program={program}
          contactEmail={settings.contactEmail}
          admissionsCtaUrl={settings.admissionsCtaUrl}
          relatedPrograms={relatedPrograms}
          previewViewport={previewViewport}
        />
      </main>

      <PublicFooter settings={settings} />
    </div>
  );
}
