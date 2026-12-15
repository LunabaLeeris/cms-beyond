import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { isSafeUrl } from '@/lib/validation/url';
import type { PublicLandingDataDTO, PublicLandingSectionDTO } from '@/modules/public/dal';
import { CampusStatsSection } from './campus-stats-section';
import { HeroSection } from './hero-section';
import { NewsSection } from './news-section';
import { ProgramsSection } from './programs-section';
import { PublicFooter } from './public-footer';
import { PublicHeader } from './public-header';

export interface LandingPageViewProps {
  data: PublicLandingDataDTO;
}

function getSafeHref(url: string | null | undefined, fallback = '#programs'): string {
  if (url && isSafeUrl(url)) {
    return url.trim();
  }
  return fallback;
}

function SafeCtaLink({
  href,
  label,
  variant = 'primary',
  analyticsSlug,
}: {
  href: string;
  label: string;
  variant?: 'primary' | 'secondary';
  analyticsSlug?: string;
}) {
  const safeHref = getSafeHref(href);
  const isExternal = safeHref.startsWith('http://') || safeHref.startsWith('https://');
  const className =
    variant === 'primary'
      ? 'inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#2ED45A] px-7 text-sm font-bold text-[#040A38] transition-colors hover:bg-[#25BA4D]'
      : 'inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 text-sm font-semibold text-white transition-colors hover:border-white/40 hover:bg-white/15';

  const trackingProps = analyticsSlug
    ? {
        'data-analytics-click': 'true',
        'data-analytics-type': 'LANDING',
        'data-analytics-slug': analyticsSlug,
        'data-analytics-path': '/',
      }
    : {};

  if (isExternal) {
    return (
      <a
        href={safeHref}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
        {...trackingProps}
      >
        {label}
      </a>
    );
  }

  return (
    <Link href={safeHref} className={className} {...trackingProps}>
      {label}
    </Link>
  );
}

export function LandingPageView({ data }: LandingPageViewProps) {
  const { settings, sections, stats, programs, news } = data;

  const orderedSections = [...sections].sort((a, b) => a.sortOrder - b.sortOrder);
  const announcementSection = orderedSections.find((s) => s.key === 'ANNOUNCEMENT');
  const mainSections = orderedSections.filter((s) => s.key !== 'ANNOUNCEMENT');

  function renderSection(section: PublicLandingSectionDTO) {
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
          />
        );

      case 'STATS':
        if (stats.length === 0) return null;
        return <CampusStatsSection key={section.key} stats={stats} />;

      case 'PROGRAMS':
        return (
          <ProgramsSection
            key={section.key}
            heading={section.heading ?? 'Programs Built for Curious Young Minds'}
            subtitle={
              section.subtitle ??
              'Age-grouped tracks combining computing foundations, hands-on engineering, and responsible technology.'
            }
            programs={programs}
          />
        );

      case 'NEWS':
        return (
          <NewsSection
            key={section.key}
            heading={section.heading ?? 'News, Announcements & Events'}
            subtitle={
              section.subtitle ??
              'Latest campus updates, parent workshops, and upcoming showcases.'
            }
            news={news}
          />
        );

      case 'ABOUT_CTA':
        return (
          <section
            key={section.key}
            id="about"
            data-section-key="ABOUT_CTA"
            className="bg-white py-16 lg:py-20"
          >
            <div id="admissions" className="mx-auto max-w-[1440px] px-5 lg:px-20">
              <div className="relative overflow-hidden rounded-3xl border border-[#1E2B6B] bg-[#040A38] p-8 text-white shadow-sm lg:p-14">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[#2ED45A]/15 blur-3xl"
                />
                <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center lg:gap-12">
                  <div className="max-w-2xl space-y-3">
                    <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#2ED45A]">
                      Our Mission
                    </p>
                    <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-[32px] sm:leading-[1.15]">
                      {section.heading ?? settings.aboutHeading}
                    </h2>
                    <p className="text-[15px] leading-relaxed text-[#CBD5E1]">
                      {settings.aboutBody}
                    </p>
                  </div>

                  <div className="flex w-full shrink-0 flex-col gap-3 sm:w-auto sm:flex-row">
                    <SafeCtaLink
                      href={settings.admissionsCtaUrl}
                      label={settings.admissionsCtaLabel}
                      variant="primary"
                      analyticsSlug="admissions-cta"
                    />
                    <SafeCtaLink
                      href={`mailto:${settings.contactEmail}`.startsWith('http') ? '#programs' : '/#news'}
                      label="Upcoming Events"
                      variant="secondary"
                      analyticsSlug="admissions-events-cta"
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>
        );

      default:
        return null;
    }
  }

  const showAnnouncement =
    Boolean(announcementSection) &&
    settings.announcementEnabled &&
    Boolean(settings.announcementText);

  return (
    <div className="flex min-h-screen flex-col bg-white text-zinc-900">
      {showAnnouncement ? (
        <div
          data-section-key="ANNOUNCEMENT"
          className="bg-[#040A38] px-5 py-2.5 text-center text-xs text-white lg:px-20"
        >
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-2 font-medium">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#2ED45A]" />
              {settings.announcementText}
            </span>
            {settings.announcementLinkLabel && settings.announcementLinkUrl && isSafeUrl(settings.announcementLinkUrl) ? (
              <Link
                href={settings.announcementLinkUrl}
                data-analytics-click="true"
                data-analytics-type="LANDING"
                data-analytics-slug="announcement-banner"
                data-analytics-path="/"
                className="inline-flex items-center gap-1 font-semibold text-[#2ED45A] transition-colors hover:text-[#6EE7B7]"
              >
                {settings.announcementLinkLabel}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}

      <PublicHeader schoolName={settings.schoolName} />

      <main className="flex-1">{mainSections.map((section) => renderSection(section))}</main>

      <PublicFooter settings={settings} />
    </div>
  );
}
