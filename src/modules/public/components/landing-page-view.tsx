import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { isSafeUrl } from '@/lib/validation/url';
import type { PublicLandingDataDTO, PublicLandingSectionDTO } from '@/modules/public/dal';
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
      ? 'inline-flex h-10 items-center justify-center rounded-md bg-zinc-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-zinc-800'
      : 'inline-flex h-10 items-center justify-center rounded-md border border-zinc-600 bg-white px-5 text-sm font-semibold text-zinc-900 transition-colors hover:bg-zinc-100';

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
        return (
          <section
            key={section.key}
            data-section-key="STATS"
            className="border-y border-zinc-300 bg-zinc-100 py-10"
          >
            <div className="mx-auto max-w-[1440px] px-5 lg:px-20">
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
                {stats.map((stat) => (
                  <div
                    key={stat.id}
                    className="flex flex-col gap-1 rounded-xl border border-zinc-300 bg-white p-5 sm:p-6"
                  >
                    <span className="text-2xl font-bold text-zinc-900 sm:text-[32px] sm:leading-10">
                      {stat.value}
                    </span>
                    <span className="text-sm font-medium text-zinc-600">{stat.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );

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
            className="bg-white py-14 lg:py-16"
          >
            <div id="admissions" className="mx-auto max-w-[1440px] px-5 lg:px-20">
              <div className="flex flex-col items-start justify-between gap-8 rounded-xl border border-zinc-300 bg-zinc-100 p-7 lg:flex-row lg:items-center lg:gap-12 lg:p-12">
                <div className="max-w-2xl space-y-3">
                  <Badge variant="secondary">Our Mission</Badge>
                  <h2 className="text-2xl font-bold tracking-tight text-zinc-900 sm:text-[28px] sm:leading-9">
                    {section.heading ?? settings.aboutHeading}
                  </h2>
                  <p className="text-[15px] leading-6 text-zinc-600">{settings.aboutBody}</p>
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
