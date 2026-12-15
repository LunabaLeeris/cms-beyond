'use client';

import * as React from 'react';
import { ArrowLeft, ArrowRight, Menu } from 'lucide-react';
import type { PreviewViewport } from '@/components/shared/responsive-preview-modal';
import { SafeImage } from '@/components/shared/safe-image';
import { SafeMarkdown } from '@/components/shared/safe-markdown';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { ProgramMetadata } from '@/modules/programs/metadata';
import { CampusStatsSection } from '@/modules/public/components/campus-stats-section';
import { HeroSection } from '@/modules/public/components/hero-section';
import { NewsSection } from '@/modules/public/components/news-section';
import { ProgramCard } from '@/modules/public/components/program-card';
import { ProgramDetailContentBody } from '@/modules/public/components/program-detail-view';
import type { PublicLandingDataDTO } from '@/modules/public/dal';
import type { AdminLandingSectionDTO } from '@/modules/sections/dal';
import type { HeroConfig } from '@/modules/settings/hero-config';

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
  metadata?: ProgramMetadata | null;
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
      <div className={cn('bg-[#F4F6FA]', isMobile ? 'p-4' : 'p-8')}>
        <p className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#4B5563]">
          Landing Page Card Preview ({viewport})
        </p>
        <div className={cn('mx-auto', isDesktop ? 'max-w-[580px]' : 'w-full')}>
          <ProgramCard
            program={{
              slug: program.slug || 'program-slug',
              title: displayTitle,
              ageGroup: program.ageGroup,
              summary: displaySummary,
              duration: program.duration.trim() || null,
              format: program.format.trim() || null,
              imageUrl: program.imageUrl || null,
              imageAlt: program.imageAlt || displayTitle,
              status: program.status,
              metadata: program.metadata,
            }}
            isPreview
            isMobilePreview={isMobile}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white">
      <ProgramDetailContentBody
        program={{
          slug: program.slug || 'program-slug',
          title: displayTitle,
          ageGroup: program.ageGroup,
          summary: displaySummary,
          bodyMarkdown: program.bodyMarkdown,
          duration: program.duration.trim() || null,
          format: program.format.trim() || null,
          imageUrl: program.imageUrl || null,
          imageAlt: program.imageAlt || displayTitle,
          status: program.status,
          metadata: program.metadata,
        }}
        contactEmail="admissions@beyondai.edu"
        admissionsCtaUrl="/#admissions"
        relatedPrograms={[]}
        previewViewport={viewport}
      />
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

  if (mode === 'card') {
    const kicker = [item.type, formattedDate ? formattedDate.toUpperCase() : null]
      .filter(Boolean)
      .join(' • ');

    return (
      <div className={cn('bg-[#F4F6FA]', isMobile ? 'p-4' : 'p-8')}>
        <p className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#4B5563]">
          Landing Page Slide Preview ({viewport})
        </p>
        <div className={cn('mx-auto', isDesktop ? 'max-w-[520px]' : 'w-full')}>
          <article className="overflow-hidden border border-[#CBD5E1] bg-white">
            {/* Soft-sky top illustration band */}
            <div className="flex h-[240px] flex-col justify-between border-b border-[#CBD5E1] bg-[#DDF0FF] px-6 pb-5 pt-4">
              <div className="flex flex-1 items-center justify-center overflow-hidden">
                {item.imageUrl ? (
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.imageAlt || displayTitle}
                    placeholderLabel="Campus Illustration"
                    className="h-[160px] w-full max-w-[300px] border-0 bg-transparent"
                  />
                ) : (
                  <div className="flex h-[150px] w-full max-w-[260px] items-center justify-center rounded-xl border border-dashed border-[#93C5FD] bg-white/50 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#040A38]/60">
                    Add Illustration
                  </div>
                )}
              </div>
              <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.12em] text-[#040A38]">
                {kicker}
              </p>
            </div>

            {/* White reading panel */}
            <div className="flex flex-col justify-between bg-white px-6 py-6">
              <div>
                <h3 className="text-[19px] font-bold leading-snug tracking-tight text-[#040A38]">
                  {displayTitle}
                </h3>
                <p className="mt-3 text-[14px] leading-relaxed text-[#4B5563]">{displayExcerpt}</p>
              </div>
              <div className="mt-5 flex items-center justify-between pt-2">
                <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#040A38]">
                  Read More
                  <ArrowRight className="h-4 w-4 text-[#2ED45A]" />
                </span>
                <Badge variant="outline" className="text-[10px]">
                  {item.status}
                </Badge>
              </div>
            </div>
          </article>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('bg-white', isMobile ? 'px-4 py-6' : 'px-10 py-10')}>
      <div className="mb-5 flex items-center justify-between gap-2 text-xs text-[#4B5563]">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#040A38]">
          <ArrowLeft className="h-3.5 w-3.5 text-[#2ED45A]" />
          Back to Beyond AI University
        </span>
        <span className="font-mono text-[#64748B]">/news/{item.slug || 'post-slug'}</span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="default">{item.type}</Badge>
        {formattedDate ? <Badge variant="secondary">{formattedDate}</Badge> : null}
        <Badge variant="outline">{item.status}</Badge>
      </div>

      <h1
        className={cn(
          'mt-4 font-extrabold tracking-tight text-[#040A38]',
          isMobile ? 'text-2xl leading-8' : 'text-4xl leading-[1.15]',
        )}
      >
        {displayTitle}
      </h1>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#4B5563]">{displayExcerpt}</p>

      <div className="mt-6 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#DDF0FF]">
        <SafeImage
          src={item.imageUrl || null}
          alt={item.imageAlt || displayTitle}
          placeholderLabel="Campus Update Illustration"
          className={cn('w-full border-0 bg-transparent', isMobile ? 'h-[200px]' : 'h-[320px]')}
        />
      </div>

      <div
        className={cn(
          'mt-8 grid gap-8',
          isDesktop ? 'grid-cols-[1fr_320px]' : 'grid-cols-1',
        )}
      >
        <div className="min-w-0">
          {item.bodyMarkdown.trim() ? (
            <SafeMarkdown content={item.bodyMarkdown} />
          ) : (
            <p className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F4F6FA] p-6 text-sm text-[#4B5563]">
              Add Safe Markdown body content to preview the full article here.
            </p>
          )}
        </div>

        <aside className="h-fit rounded-2xl border border-[#1E2B6B] bg-[#040A38] p-6 text-white">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[#2ED45A]">
            {item.type === 'EVENT' ? 'Event Information' : 'Update Details'}
          </p>
          <dl className="mt-4 space-y-3 text-xs">
            <div className="flex justify-between gap-2 border-b border-white/10 pb-2.5">
              <dt className="text-slate-300">Category</dt>
              <dd className="font-semibold text-white">{item.type}</dd>
            </div>
            {formattedDate ? (
              <div className="flex justify-between gap-2 border-b border-white/10 pb-2.5">
                <dt className="text-slate-300">Event Date</dt>
                <dd className="font-semibold text-white">{formattedDate}</dd>
              </div>
            ) : null}
            {item.eventLocation.trim() ? (
              <div className="flex justify-between gap-2 border-b border-white/10 pb-2.5">
                <dt className="text-slate-300">Location</dt>
                <dd className="text-right font-semibold text-white">{item.eventLocation}</dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-2">
              <dt className="text-slate-300">Status</dt>
              <dd className="font-semibold text-[#2ED45A]">{item.status}</dd>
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
  heroConfig?: HeroConfig;
  aboutHeading: string;
  aboutBody: string;
  admissionsCtaLabel: string;
  footerNote: string;
}

export interface PreviewStatItem {
  value: string;
  label: string;
  description?: string | null;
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
        'flex items-center justify-between border-b border-[#E2E8F0] bg-white',
        isMobile ? 'h-14 px-4' : 'h-16 px-10',
      )}
    >
      <div className="flex items-center gap-2.5">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#040A38] font-mono text-[10px] font-bold text-[#2ED45A]">
          BA
        </span>
        <span className="text-sm font-bold tracking-tight text-[#040A38]">
          {schoolName.trim() || 'Beyond AI University'}
        </span>
      </div>

      {isMobile ? (
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E2E8F0] bg-[#F4F6FA] text-[#040A38]">
          <Menu className="h-4 w-4" />
        </span>
      ) : (
        <div className="flex h-full items-center">
          {['Programs', 'News & Events', 'About', 'Admissions'].map((label) => (
            <span
              key={label}
              className="flex h-full items-center border-l border-[#E2E8F0] px-4 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#4B5563]"
            >
              {label}
            </span>
          ))}
          <div className="flex h-full items-center border-l border-[#E2E8F0] pl-4">
            <span className="rounded-full bg-[#040A38] px-3.5 py-1.5 text-[11px] font-semibold text-white">
              Staff CMS
            </span>
          </div>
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
        'border-t border-[#1E2B6B] bg-[#040A38] text-xs text-slate-300',
        isMobile ? 'px-4 py-8' : 'px-10 py-10',
      )}
    >
      <div
        className={cn(
          'grid gap-6',
          viewport === 'desktop' ? 'grid-cols-3' : 'grid-cols-1',
        )}
      >
        <div>
          <p className="text-sm font-bold text-white">{schoolName || 'Beyond AI University'}</p>
          <p className="mt-1.5 text-slate-300">{tagline}</p>
        </div>
        <div className="space-y-1">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#2ED45A]">
            Contact
          </p>
          <p>{contactEmail}</p>
          {contactPhone ? <p>{contactPhone}</p> : null}
          {campusAddress ? <p>{campusAddress}</p> : null}
        </div>
        <div className="space-y-1">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#2ED45A]">
            Youth-Safe Commitment
          </p>
          <p>{footerNote || 'Zero third-party trackers. Built for young learners and families.'}</p>
        </div>
      </div>
    </footer>
  );
}

export function HeroOnlyPreviewCanvas({
  settings,
  viewport,
}: {
  settings: SitePreviewSettingsData;
  viewport: PreviewViewport;
}) {
  return (
    <div className="flex flex-col">
      {settings.announcementEnabled && settings.announcementText.trim() ? (
        <div className="bg-[#040A38] px-4 py-2 text-center text-xs text-white">
          <span className="inline-flex items-center gap-2 font-medium">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#2ED45A]" />
            {settings.announcementText}
          </span>
          {settings.announcementLinkLabel.trim() ? (
            <span className="ml-2 font-semibold text-[#2ED45A]">
              {settings.announcementLinkLabel} →
            </span>
          ) : null}
        </div>
      ) : null}

      <PreviewPublicHeader schoolName={settings.schoolName} viewport={viewport} />

      <HeroSection
        schoolName={settings.schoolName}
        eyebrow={settings.heroEyebrow}
        headline={settings.heroHeadline}
        subheadline={settings.heroSubheadline}
        primaryCtaLabel={settings.heroPrimaryCtaLabel}
        primaryCtaUrl="#programs"
        secondaryCtaLabel={settings.heroSecondaryCtaLabel}
        secondaryCtaUrl="#news"
        imageUrl={settings.heroImageUrl || null}
        imageAlt={settings.heroImageAlt || settings.schoolName}
        heroConfig={settings.heroConfig}
        previewViewport={viewport}
      />
    </div>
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
        <div className="bg-[#040A38] px-4 py-2.5 text-center text-xs text-white">
          <span className="inline-flex items-center gap-2 font-medium">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#2ED45A]" />
            {settings.announcementText}
          </span>
          {settings.announcementLinkLabel.trim() ? (
            <span className="ml-2 font-semibold text-[#2ED45A]">
              {settings.announcementLinkLabel} →
            </span>
          ) : null}
        </div>
      ) : null}

      <PreviewPublicHeader schoolName={settings.schoolName} viewport={viewport} />

      {/* Hero Section */}
      <HeroSection
        schoolName={settings.schoolName}
        eyebrow={settings.heroEyebrow}
        headline={settings.heroHeadline}
        subheadline={settings.heroSubheadline}
        primaryCtaLabel={settings.heroPrimaryCtaLabel}
        primaryCtaUrl="#programs"
        secondaryCtaLabel={settings.heroSecondaryCtaLabel}
        secondaryCtaUrl="#news"
        imageUrl={settings.heroImageUrl || null}
        imageAlt={settings.heroImageAlt || settings.schoolName}
        heroConfig={settings.heroConfig}
        previewViewport={viewport}
      />

      {/* Campus Stats Strip */}
      {visibleStats.length > 0 ? (
        <CampusStatsSection stats={visibleStats} previewViewport={viewport} />
      ) : null}

      {/* About & Admissions CTA */}
      <section className={cn('bg-white', isMobile ? 'px-4 py-8' : 'px-10 py-12')}>
        <div
          className={cn(
            'flex justify-between gap-6 rounded-3xl border border-[#1E2B6B] bg-[#040A38] text-white',
            isDesktop ? 'flex-row items-center p-10' : 'flex-col items-start p-6',
          )}
        >
          <div className="max-w-xl space-y-2.5">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#2ED45A]">
              Our Mission
            </p>
            <h2 className="text-xl font-extrabold text-white">
              {settings.aboutHeading.trim() || 'Our Mission'}
            </h2>
            <p className="text-sm leading-6 text-[#CBD5E1]">{settings.aboutBody}</p>
          </div>
          <span className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-[#2ED45A] px-6 text-xs font-bold text-[#040A38]">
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
        <div className="bg-[#040A38] px-4 py-2.5 text-center text-xs text-white">
          <span className="inline-flex items-center gap-2 font-medium">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#2ED45A]" />
            {settings.announcementText}
          </span>
          {settings.announcementLinkLabel ? (
            <span className="ml-2 font-semibold text-[#2ED45A]">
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
                <HeroSection
                  key={section.key}
                  schoolName={settings.schoolName}
                  eyebrow={settings.heroEyebrow}
                  headline={section.heading?.trim() || settings.heroHeadline}
                  subheadline={section.subtitle?.trim() || settings.heroSubheadline}
                  primaryCtaLabel={settings.heroPrimaryCtaLabel}
                  primaryCtaUrl={settings.heroPrimaryCtaUrl}
                  secondaryCtaLabel={settings.heroSecondaryCtaLabel}
                  secondaryCtaUrl={settings.heroSecondaryCtaUrl}
                  imageUrl={settings.heroImageUrl}
                  imageAlt={settings.heroImageAlt}
                  heroConfig={settings.heroConfig}
                  previewViewport={viewport}
                />
              );

            case 'STATS':
              return (
                <CampusStatsSection
                  key={section.key}
                  stats={stats}
                  previewViewport={viewport}
                />
              );

            case 'PROGRAMS':
              return (
                <section
                  key={section.key}
                  className={cn(
                    'border-b border-[#E2E8F0] bg-[#F4F6FA]',
                    isMobile ? 'px-4 py-8' : 'px-10 py-12',
                  )}
                >
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#14532D]">
                    Academic Pathways
                  </span>
                  <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#040A38]">
                    {section.heading?.trim() || 'Programs Built for Curious Young Minds'}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#4B5563]">
                    {section.subtitle?.trim() ||
                      'Age-grouped tracks combining computing foundations, hands-on engineering, and responsible technology.'}
                  </p>
                  <div
                    className={cn('mt-6 grid gap-5', isMobile ? 'grid-cols-1' : 'grid-cols-2')}
                  >
                    {programs.slice(0, 4).map((prog) => (
                      <ProgramCard
                        key={prog.id}
                        program={prog}
                        isPreview
                        isMobilePreview={isMobile}
                      />
                    ))}
                  </div>
                </section>
              );

            case 'NEWS':
              return (
                <NewsSection
                  key={section.key}
                  heading={section.heading?.trim() || 'News, Announcements & Events'}
                  subtitle={
                    section.subtitle?.trim() ||
                    'Latest campus updates, parent workshops, and upcoming showcases.'
                  }
                  news={news}
                  previewViewport={viewport}
                />
              );

            case 'ABOUT_CTA':
              return (
                <section
                  key={section.key}
                  className={cn('bg-white', isMobile ? 'px-4 py-8' : 'px-10 py-12')}
                >
                  <div
                    className={cn(
                      'flex justify-between gap-6 rounded-3xl border border-[#1E2B6B] bg-[#040A38] text-white',
                      isDesktop ? 'flex-row items-center p-10' : 'flex-col items-start p-6',
                    )}
                  >
                    <div className="max-w-xl space-y-2.5">
                      <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#2ED45A]">
                        Our Mission
                      </p>
                      <h2 className="text-xl font-extrabold text-white">
                        {section.heading?.trim() || settings.aboutHeading}
                      </h2>
                      <p className="text-sm leading-6 text-[#CBD5E1]">
                        {section.subtitle?.trim() || settings.aboutBody}
                      </p>
                    </div>
                    <span className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-[#2ED45A] px-6 text-xs font-bold text-[#040A38]">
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
