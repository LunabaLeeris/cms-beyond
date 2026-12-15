'use client';

import * as React from 'react';
import { ArrowLeft, ArrowRight, Menu } from 'lucide-react';
import type { PreviewViewport } from '@/components/shared/responsive-preview-modal';
import { SafeImage } from '@/components/shared/safe-image';
import { SafeMarkdown } from '@/components/shared/safe-markdown';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { PublicLandingDataDTO } from '@/modules/public/dal';
import type { AdminLandingSectionDTO } from '@/modules/sections/dal';

/* -------------------------------------------------------------------------- */
/* Program Card & Detail Preview                                              */
/* -------------------------------------------------------------------------- */

export interface ProgramPreviewData {
  title: string;
  slug: string;
  ageGroup: string;
  duration: string;
  format: string;
  summary: string;
  bodyMarkdown: string;
  imageUrl: string;
  imageAlt: string;
  status: 'DRAFT' | 'PUBLISHED';
}

export function ProgramPreviewCanvas({
  program,
  viewport,
  mode,
}: {
  program: ProgramPreviewData;
  viewport: PreviewViewport;
  mode: 'card' | 'detail';
}) {
  const isMobile = viewport === 'mobile';
  const isDesktop = viewport === 'desktop';
  const displayTitle = program.title.trim() || 'Untitled Program Track';
  const displaySummary =
    program.summary.trim() || 'Add a card summary to preview how families see this track.';

  if (mode === 'card') {
    return (
      <div className={cn('bg-zinc-50', isMobile ? 'p-4' : 'p-8')}>
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
          Landing Page Card Preview ({viewport})
        </p>
        <div className={cn('mx-auto', isDesktop ? 'max-w-[560px]' : 'w-full')}>
          <article className="flex flex-col gap-3.5 rounded-xl border border-zinc-300 bg-white p-5">
            <SafeImage
              src={program.imageUrl || null}
              alt={program.imageAlt || displayTitle}
              placeholderLabel="Program Photo"
              className={cn('w-full', isMobile ? 'h-[170px]' : 'h-[200px]')}
            />

            <div className="flex items-center justify-between gap-2">
              <Badge variant="secondary">{program.ageGroup}</Badge>
              {program.duration.trim() ? (
                <span className="text-xs font-medium text-zinc-500">{program.duration}</span>
              ) : null}
            </div>

            <h3 className="text-xl font-bold leading-7 text-zinc-900">{displayTitle}</h3>
            <p className="text-sm leading-5 text-zinc-600">{displaySummary}</p>

            <div className="flex items-center justify-between border-t border-zinc-200 pt-3">
              <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-zinc-900">
                View Program
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
              <Badge variant="outline" className="text-[10px]">
                {program.status}
              </Badge>
            </div>
          </article>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('bg-white', isMobile ? 'px-4 py-6' : 'px-10 py-10')}>
      <div className="mb-4 flex items-center justify-between gap-2 text-xs text-zinc-500">
        <span className="inline-flex items-center gap-1 font-medium">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Beyond AI University
        </span>
        <span className="font-mono">/programs/{program.slug || 'program-slug'}</span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary">{program.ageGroup}</Badge>
        {program.duration.trim() ? (
          <Badge variant="outline">{program.duration}</Badge>
        ) : null}
        <Badge variant="outline">{program.status}</Badge>
      </div>

      <h1
        className={cn(
          'mt-3 font-bold tracking-tight text-zinc-900',
          isMobile ? 'text-2xl leading-8' : 'text-3xl leading-10',
        )}
      >
        {displayTitle}
      </h1>
      <p className="mt-2.5 max-w-3xl text-sm leading-6 text-zinc-600">{displaySummary}</p>

      <SafeImage
        src={program.imageUrl || null}
        alt={program.imageAlt || displayTitle}
        placeholderLabel="Program Feature Photo"
        className={cn('mt-6 w-full', isMobile ? 'h-[190px]' : 'h-[300px]')}
      />

      <div
        className={cn(
          'mt-8 grid gap-8',
          isDesktop ? 'grid-cols-[1fr_300px]' : 'grid-cols-1',
        )}
      >
        <div className="min-w-0">
          {program.bodyMarkdown.trim() ? (
            <SafeMarkdown content={program.bodyMarkdown} />
          ) : (
            <p className="rounded-lg border border-dashed border-zinc-300 p-6 text-sm text-zinc-500">
              Add Safe Markdown body content to preview the full curriculum overview here.
            </p>
          )}
        </div>

        <aside className="rounded-xl border border-zinc-300 bg-zinc-100 p-5">
          <h2 className="text-sm font-bold text-zinc-900">Program Details</h2>
          <dl className="mt-3 space-y-2.5 text-xs">
            <div className="flex justify-between gap-2 border-b border-zinc-300 pb-2">
              <dt className="text-zinc-500">Age Group</dt>
              <dd className="font-semibold text-zinc-900">{program.ageGroup}</dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-zinc-300 pb-2">
              <dt className="text-zinc-500">Duration</dt>
              <dd className="font-semibold text-zinc-900">
                {program.duration.trim() || 'Flexible Cohort'}
              </dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-zinc-300 pb-2">
              <dt className="text-zinc-500">Format</dt>
              <dd className="font-semibold text-zinc-900">
                {program.format.trim() || 'On-Campus Studio'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-zinc-500">Status</dt>
              <dd className="font-semibold text-zinc-900">{program.status}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* News & Events Card & Detail Preview                                        */
/* -------------------------------------------------------------------------- */

export interface NewsPreviewData {
  title: string;
  slug: string;
  type: 'NEWS' | 'EVENT' | 'ANNOUNCEMENT';
  eventDate: string;
  eventLocation: string;
  excerpt: string;
  bodyMarkdown: string;
  imageUrl: string;
  imageAlt: string;
  status: 'DRAFT' | 'PUBLISHED';
}

function formatPreviewDate(raw: string): string | null {
  if (!raw.trim()) return null;
  const d = new Date(raw.includes('T') ? raw : `${raw}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return raw;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(d);
}

export function NewsPreviewCanvas({
  item,
  viewport,
  mode,
}: {
  item: NewsPreviewData;
  viewport: PreviewViewport;
  mode: 'card' | 'detail';
}) {
  const isMobile = viewport === 'mobile';
  const isDesktop = viewport === 'desktop';
  const displayTitle = item.title.trim() || 'Untitled Campus Update';
  const displayExcerpt =
    item.excerpt.trim() || 'Add an excerpt to preview how this post appears on the landing page.';
  const formattedDate = formatPreviewDate(item.eventDate);
  const metaLine = [formattedDate, item.eventLocation.trim()].filter(Boolean).join(' • ');

  if (mode === 'card') {
    return (
      <div className={cn('bg-zinc-50', isMobile ? 'p-4' : 'p-8')}>
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
          Landing Page Card Preview ({viewport})
        </p>
        <div className={cn('mx-auto', isDesktop ? 'max-w-[380px]' : 'w-full')}>
          <article className="flex flex-col gap-3 rounded-xl border border-zinc-300 bg-white p-5">
            <SafeImage
              src={item.imageUrl || null}
              alt={item.imageAlt || displayTitle}
              placeholderLabel="News Photo"
              className="h-[150px] w-full"
            />

            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="border-zinc-500 text-zinc-600">
                {item.type}
              </Badge>
              {metaLine ? <span className="text-xs text-zinc-500">{metaLine}</span> : null}
            </div>

            <h3 className="text-lg font-bold leading-6 text-zinc-900">{displayTitle}</h3>
            <p className="text-sm leading-5 text-zinc-600">{displayExcerpt}</p>

            <div className="flex items-center justify-between pt-1">
              <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-zinc-900">
                Read More
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
              <Badge variant="outline" className="text-[10px]">
                {item.status}
              </Badge>
            </div>
          </article>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('bg-white', isMobile ? 'px-4 py-6' : 'px-10 py-10')}>
      <div className="mb-4 flex items-center justify-between gap-2 text-xs text-zinc-500">
        <span className="inline-flex items-center gap-1 font-medium">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Beyond AI University
        </span>
        <span className="font-mono">/news/{item.slug || 'post-slug'}</span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary">{item.type}</Badge>
        {formattedDate ? <Badge variant="outline">{formattedDate}</Badge> : null}
        <Badge variant="outline">{item.status}</Badge>
      </div>

      <h1
        className={cn(
          'mt-3 font-bold tracking-tight text-zinc-900',
          isMobile ? 'text-2xl leading-8' : 'text-3xl leading-10',
        )}
      >
        {displayTitle}
      </h1>
      <p className="mt-2.5 max-w-3xl text-sm leading-6 text-zinc-600">{displayExcerpt}</p>

      <SafeImage
        src={item.imageUrl || null}
        alt={item.imageAlt || displayTitle}
        placeholderLabel="Campus Update Photo"
        className={cn('mt-6 w-full', isMobile ? 'h-[190px]' : 'h-[300px]')}
      />

      <div
        className={cn(
          'mt-8 grid gap-8',
          isDesktop ? 'grid-cols-[1fr_300px]' : 'grid-cols-1',
        )}
      >
        <div className="min-w-0">
          {item.bodyMarkdown.trim() ? (
            <SafeMarkdown content={item.bodyMarkdown} />
          ) : (
            <p className="rounded-lg border border-dashed border-zinc-300 p-6 text-sm text-zinc-500">
              Add Safe Markdown body content to preview the full article here.
            </p>
          )}
        </div>

        <aside className="rounded-xl border border-zinc-300 bg-zinc-100 p-5">
          <h2 className="text-sm font-bold text-zinc-900">
            {item.type === 'EVENT' ? 'Event Information' : 'Update Details'}
          </h2>
          <dl className="mt-3 space-y-2.5 text-xs">
            <div className="flex justify-between gap-2 border-b border-zinc-300 pb-2">
              <dt className="text-zinc-500">Category</dt>
              <dd className="font-semibold text-zinc-900">{item.type}</dd>
            </div>
            {formattedDate ? (
              <div className="flex justify-between gap-2 border-b border-zinc-300 pb-2">
                <dt className="text-zinc-500">Event Date</dt>
                <dd className="font-semibold text-zinc-900">{formattedDate}</dd>
              </div>
            ) : null}
            {item.eventLocation.trim() ? (
              <div className="flex justify-between gap-2 border-b border-zinc-300 pb-2">
                <dt className="text-zinc-500">Location</dt>
                <dd className="font-semibold text-zinc-900">{item.eventLocation}</dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-2">
              <dt className="text-zinc-500">Status</dt>
              <dd className="font-semibold text-zinc-900">{item.status}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Site, Hero & Stats + Full Landing Sections Responsive Preview              */
/* -------------------------------------------------------------------------- */

export interface SitePreviewSettingsData {
  schoolName: string;
  tagline: string;
  contactEmail: string;
  contactPhone: string;
  campusAddress: string;
  announcementEnabled: boolean;
  announcementText: string;
  announcementLinkLabel: string;
  heroEyebrow: string;
  heroHeadline: string;
  heroSubheadline: string;
  heroPrimaryCtaLabel: string;
  heroSecondaryCtaLabel: string;
  heroImageUrl: string;
  heroImageAlt: string;
  aboutHeading: string;
  aboutBody: string;
  admissionsCtaLabel: string;
  footerNote: string;
}

export interface PreviewStatItem {
  value: string;
  label: string;
  isVisible: boolean;
}

function PreviewPublicHeader({
  schoolName,
  viewport,
}: {
  schoolName: string;
  viewport: PreviewViewport;
}) {
  const isMobile = viewport === 'mobile';
  return (
    <header
      className={cn(
        'flex items-center justify-between border-b border-zinc-300 bg-white',
        isMobile ? 'px-4 py-3.5' : 'px-10 py-4',
      )}
    >
      <div className="flex items-center gap-2.5">
        <span className="flex h-7 w-7 items-center justify-center rounded bg-zinc-900 text-xs font-bold text-white">
          BA
        </span>
        <span className="text-sm font-bold text-zinc-900">
          {schoolName.trim() || 'Beyond AI University'}
        </span>
      </div>

      {isMobile ? (
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-300 text-zinc-700">
          <Menu className="h-4 w-4" />
        </span>
      ) : (
        <div className="flex items-center gap-5 text-xs font-medium text-zinc-700">
          <span>Programs</span>
          <span>News &amp; Events</span>
          <span>About</span>
          <span className="rounded-md border border-zinc-500 px-3 py-1.5 font-semibold text-zinc-900">
            Staff CMS
          </span>
        </div>
      )}
    </header>
  );
}

function PreviewPublicFooter({
  schoolName,
  tagline,
  contactEmail,
  contactPhone,
  campusAddress,
  footerNote,
  viewport,
}: {
  schoolName: string;
  tagline: string;
  contactEmail: string;
  contactPhone: string;
  campusAddress: string;
  footerNote: string;
  viewport: PreviewViewport;
}) {
  const isMobile = viewport === 'mobile';
  return (
    <footer
      className={cn(
        'border-t border-zinc-300 bg-zinc-100 text-xs text-zinc-600',
        isMobile ? 'px-4 py-6' : 'px-10 py-8',
      )}
    >
      <div
        className={cn(
          'grid gap-6',
          viewport === 'desktop' ? 'grid-cols-3' : 'grid-cols-1',
        )}
      >
        <div>
          <p className="text-sm font-bold text-zinc-900">{schoolName || 'Beyond AI University'}</p>
          <p className="mt-1">{tagline}</p>
        </div>
        <div className="space-y-1">
          <p className="font-semibold text-zinc-900">Contact</p>
          <p>{contactEmail}</p>
          {contactPhone ? <p>{contactPhone}</p> : null}
          {campusAddress ? <p>{campusAddress}</p> : null}
        </div>
        <div className="space-y-1">
          <p className="font-semibold text-zinc-900">Youth-Safe Commitment</p>
          <p>{footerNote || 'Zero third-party trackers. Built for young learners and families.'}</p>
        </div>
      </div>
    </footer>
  );
}

export function SiteHeroStatsPreviewCanvas({
  settings,
  stats,
  viewport,
}: {
  settings: SitePreviewSettingsData;
  stats: PreviewStatItem[];
  viewport: PreviewViewport;
}) {
  const isMobile = viewport === 'mobile';
  const isDesktop = viewport === 'desktop';
  const visibleStats = stats.filter((s) => s.isVisible && (s.value.trim() || s.label.trim()));

  return (
    <div className="flex flex-col">
      {/* Announcement Banner */}
      {settings.announcementEnabled && settings.announcementText.trim() ? (
        <div className="bg-zinc-900 px-4 py-2.5 text-center text-xs text-white">
          <span>{settings.announcementText}</span>
          {settings.announcementLinkLabel.trim() ? (
            <span className="ml-2 font-semibold underline underline-offset-4">
              {settings.announcementLinkLabel} →
            </span>
          ) : null}
        </div>
      ) : null}

      <PreviewPublicHeader schoolName={settings.schoolName} viewport={viewport} />

      {/* Hero Section */}
      <section className={cn('bg-white', isMobile ? 'px-4 py-8' : 'px-10 py-12')}>
        <div
          className={cn(
            'grid items-center gap-8',
            isDesktop ? 'grid-cols-[1fr_460px]' : 'grid-cols-1',
          )}
        >
          <div className="flex flex-col items-start gap-4">
            {settings.heroEyebrow.trim() ? (
              <Badge variant="secondary">{settings.heroEyebrow}</Badge>
            ) : null}
            <h1
              className={cn(
                'font-bold tracking-tight text-zinc-900',
                isMobile ? 'text-2xl leading-8' : 'text-4xl leading-[44px]',
              )}
            >
              {settings.heroHeadline.trim() || 'Hero Headline'}
            </h1>
            <p className="text-sm leading-6 text-zinc-600">
              {settings.heroSubheadline.trim() || 'Hero subheadline preview.'}
            </p>
            <div className={cn('flex gap-2.5', isMobile ? 'w-full flex-col' : 'flex-row')}>
              <span className="inline-flex h-10 items-center justify-center rounded-md bg-zinc-900 px-5 text-xs font-semibold text-white">
                {settings.heroPrimaryCtaLabel.trim() || 'Explore Programs'}
              </span>
              {settings.heroSecondaryCtaLabel.trim() ? (
                <span className="inline-flex h-10 items-center justify-center rounded-md border border-zinc-600 bg-white px-5 text-xs font-semibold text-zinc-900">
                  {settings.heroSecondaryCtaLabel}
                </span>
              ) : null}
            </div>
          </div>

          <SafeImage
            src={settings.heroImageUrl || null}
            alt={settings.heroImageAlt || settings.schoolName}
            placeholderLabel="Hero Campus Photo"
            className={cn('w-full', isMobile ? 'h-[210px]' : 'h-[300px]')}
          />
        </div>
      </section>

      {/* Campus Stats Strip */}
      {visibleStats.length > 0 ? (
        <section
          className={cn(
            'border-y border-zinc-300 bg-zinc-100',
            isMobile ? 'px-4 py-6' : 'px-10 py-8',
          )}
        >
          <div className={cn('grid gap-4', isDesktop ? 'grid-cols-4' : 'grid-cols-2')}>
            {visibleStats.map((stat, idx) => (
              <div
                key={`${stat.label}-${idx}`}
                className="flex flex-col gap-1 rounded-xl border border-zinc-300 bg-white p-4"
              >
                <span className={cn('font-bold text-zinc-900', isMobile ? 'text-xl' : 'text-2xl')}>
                  {stat.value || '—'}
                </span>
                <span className="text-xs font-medium text-zinc-600">{stat.label || 'Metric'}</span>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* About & Admissions CTA */}
      <section className={cn('bg-white', isMobile ? 'px-4 py-8' : 'px-10 py-10')}>
        <div
          className={cn(
            'flex justify-between gap-6 rounded-xl border border-zinc-300 bg-zinc-100',
            isDesktop ? 'flex-row items-center p-10' : 'flex-col items-start p-6',
          )}
        >
          <div className="max-w-xl space-y-2">
            <Badge variant="secondary">Our Mission</Badge>
            <h2 className="text-xl font-bold text-zinc-900">
              {settings.aboutHeading.trim() || 'Our Mission'}
            </h2>
            <p className="text-sm leading-6 text-zinc-600">{settings.aboutBody}</p>
          </div>
          <span className="inline-flex h-10 shrink-0 items-center justify-center rounded-md bg-zinc-900 px-5 text-xs font-semibold text-white">
            {settings.admissionsCtaLabel.trim() || 'Admissions Info'}
          </span>
        </div>
      </section>

      <PreviewPublicFooter
        schoolName={settings.schoolName}
        tagline={settings.tagline}
        contactEmail={settings.contactEmail}
        contactPhone={settings.contactPhone}
        campusAddress={settings.campusAddress}
        footerNote={settings.footerNote}
        viewport={viewport}
      />
    </div>
  );
}

export function LandingSectionsPreviewCanvas({
  draftSections,
  landingData,
  viewport,
}: {
  draftSections: AdminLandingSectionDTO[];
  landingData: PublicLandingDataDTO;
  viewport: PreviewViewport;
}) {
  const isMobile = viewport === 'mobile';
  const isDesktop = viewport === 'desktop';
  const { settings, stats, programs, news } = landingData;

  const visibleOrdered = [...draftSections]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .filter((s) => s.isVisible);

  const announcementSection = visibleOrdered.find((s) => s.key === 'ANNOUNCEMENT');
  const mainSections = visibleOrdered.filter((s) => s.key !== 'ANNOUNCEMENT');

  return (
    <div className="flex flex-col">
      {announcementSection && settings.announcementEnabled && settings.announcementText ? (
        <div className="bg-zinc-900 px-4 py-2.5 text-center text-xs text-white">
          <span>{settings.announcementText}</span>
          {settings.announcementLinkLabel ? (
            <span className="ml-2 font-semibold underline underline-offset-4">
              {settings.announcementLinkLabel} →
            </span>
          ) : null}
        </div>
      ) : null}

      <PreviewPublicHeader schoolName={settings.schoolName} viewport={viewport} />

      {mainSections.length === 0 ? (
        <div className="px-6 py-16 text-center text-sm text-zinc-500">
          All landing sections are currently toggled Hidden. Enable at least one section to preview
          it here.
        </div>
      ) : (
        mainSections.map((section) => {
          switch (section.key) {
            case 'HERO':
              return (
                <section
                  key={section.key}
                  className={cn('bg-white', isMobile ? 'px-4 py-8' : 'px-10 py-12')}
                >
                  <div
                    className={cn(
                      'grid items-center gap-8',
                      isDesktop ? 'grid-cols-[1fr_440px]' : 'grid-cols-1',
                    )}
                  >
                    <div className="flex flex-col items-start gap-4">
                      {settings.heroEyebrow ? (
                        <Badge variant="secondary">{settings.heroEyebrow}</Badge>
                      ) : null}
                      <h1
                        className={cn(
                          'font-bold tracking-tight text-zinc-900',
                          isMobile ? 'text-2xl leading-8' : 'text-4xl leading-[44px]',
                        )}
                      >
                        {section.heading?.trim() || settings.heroHeadline}
                      </h1>
                      <p className="text-sm leading-6 text-zinc-600">
                        {section.subtitle?.trim() || settings.heroSubheadline}
                      </p>
                      <div className={cn('flex gap-2.5', isMobile ? 'w-full flex-col' : 'flex-row')}>
                        <span className="inline-flex h-10 items-center justify-center rounded-md bg-zinc-900 px-5 text-xs font-semibold text-white">
                          {settings.heroPrimaryCtaLabel}
                        </span>
                        {settings.heroSecondaryCtaLabel ? (
                          <span className="inline-flex h-10 items-center justify-center rounded-md border border-zinc-600 bg-white px-5 text-xs font-semibold text-zinc-900">
                            {settings.heroSecondaryCtaLabel}
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <SafeImage
                      src={settings.heroImageUrl}
                      alt={settings.heroImageAlt ?? settings.schoolName}
                      placeholderLabel="Hero Campus Photo"
                      className={cn('w-full', isMobile ? 'h-[200px]' : 'h-[280px]')}
                    />
                  </div>
                </section>
              );

            case 'STATS':
              return (
                <section
                  key={section.key}
                  className={cn(
                    'border-y border-zinc-300 bg-zinc-100',
                    isMobile ? 'px-4 py-6' : 'px-10 py-8',
                  )}
                >
                  <div className={cn('grid gap-4', isDesktop ? 'grid-cols-4' : 'grid-cols-2')}>
                    {stats.map((stat) => (
                      <div
                        key={stat.id}
                        className="flex flex-col gap-1 rounded-xl border border-zinc-300 bg-white p-4"
                      >
                        <span className="text-2xl font-bold text-zinc-900">{stat.value}</span>
                        <span className="text-xs font-medium text-zinc-600">{stat.label}</span>
                      </div>
                    ))}
                  </div>
                </section>
              );

            case 'PROGRAMS':
              return (
                <section
                  key={section.key}
                  className={cn('bg-white', isMobile ? 'px-4 py-8' : 'px-10 py-12')}
                >
                  <h2 className="text-2xl font-bold text-zinc-900">
                    {section.heading?.trim() || 'Programs Built for Curious Young Minds'}
                  </h2>
                  <p className="mt-1.5 text-sm text-zinc-600">
                    {section.subtitle?.trim() ||
                      'Age-grouped tracks combining computing foundations, hands-on engineering, and responsible technology.'}
                  </p>
                  <div
                    className={cn('mt-6 grid gap-5', isMobile ? 'grid-cols-1' : 'grid-cols-2')}
                  >
                    {programs.slice(0, 4).map((prog) => (
                      <article
                        key={prog.id}
                        className="flex flex-col gap-2.5 rounded-xl border border-zinc-300 bg-white p-4"
                      >
                        <SafeImage
                          src={prog.imageUrl}
                          alt={prog.imageAlt ?? prog.title}
                          placeholderLabel="Program Photo"
                          className="h-[140px] w-full"
                        />
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant="secondary">{prog.ageGroup}</Badge>
                          {prog.duration ? (
                            <span className="text-[11px] text-zinc-500">{prog.duration}</span>
                          ) : null}
                        </div>
                        <h3 className="text-base font-bold text-zinc-900">{prog.title}</h3>
                        <p className="line-clamp-2 text-xs text-zinc-600">{prog.summary}</p>
                      </article>
                    ))}
                  </div>
                </section>
              );

            case 'NEWS':
              return (
                <section
                  key={section.key}
                  className={cn(
                    'border-t border-zinc-300 bg-zinc-100',
                    isMobile ? 'px-4 py-8' : 'px-10 py-12',
                  )}
                >
                  <h2 className="text-2xl font-bold text-zinc-900">
                    {section.heading?.trim() || 'News, Announcements & Events'}
                  </h2>
                  <p className="mt-1.5 text-sm text-zinc-600">
                    {section.subtitle?.trim() ||
                      'Latest campus updates, parent workshops, and upcoming showcases.'}
                  </p>
                  <div
                    className={cn(
                      'mt-6 grid gap-5',
                      isDesktop ? 'grid-cols-3' : isMobile ? 'grid-cols-1' : 'grid-cols-2',
                    )}
                  >
                    {news.slice(0, 3).map((item) => (
                      <article
                        key={item.id}
                        className="flex flex-col gap-2.5 rounded-xl border border-zinc-300 bg-white p-4"
                      >
                        <SafeImage
                          src={item.imageUrl}
                          alt={item.imageAlt ?? item.title}
                          placeholderLabel="News Photo"
                          className="h-[120px] w-full"
                        />
                        <Badge variant="outline" className="w-fit text-[10px]">
                          {item.type}
                        </Badge>
                        <h3 className="text-sm font-bold text-zinc-900">{item.title}</h3>
                        <p className="line-clamp-2 text-xs text-zinc-600">{item.excerpt}</p>
                      </article>
                    ))}
                  </div>
                </section>
              );

            case 'ABOUT_CTA':
              return (
                <section
                  key={section.key}
                  className={cn('bg-white', isMobile ? 'px-4 py-8' : 'px-10 py-10')}
                >
                  <div
                    className={cn(
                      'flex justify-between gap-6 rounded-xl border border-zinc-300 bg-zinc-100',
                      isDesktop ? 'flex-row items-center p-10' : 'flex-col items-start p-6',
                    )}
                  >
                    <div className="max-w-xl space-y-2">
                      <Badge variant="secondary">Our Mission</Badge>
                      <h2 className="text-xl font-bold text-zinc-900">
                        {section.heading?.trim() || settings.aboutHeading}
                      </h2>
                      <p className="text-sm leading-6 text-zinc-600">
                        {section.subtitle?.trim() || settings.aboutBody}
                      </p>
                    </div>
                    <span className="inline-flex h-10 shrink-0 items-center justify-center rounded-md bg-zinc-900 px-5 text-xs font-semibold text-white">
                      {settings.admissionsCtaLabel}
                    </span>
                  </div>
                </section>
              );

            default:
              return null;
          }
        })
      )}

      <PreviewPublicFooter
        schoolName={settings.schoolName}
        tagline={settings.tagline}
        contactEmail={settings.contactEmail}
        contactPhone={settings.contactPhone ?? ''}
        campusAddress={settings.campusAddress ?? ''}
        footerNote={settings.footerNote ?? ''}
        viewport={viewport}
      />
    </div>
  );
}
