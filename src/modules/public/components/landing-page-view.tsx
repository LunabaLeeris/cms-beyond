import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { BackToTopButton } from '@/components/shared/back-to-top-button';
import { ScrollReveal } from '@/components/shared/scroll-reveal';
import { isSafeUrl } from '@/lib/validation/url';
import type { PublicLandingDataDTO, PublicLandingSectionDTO } from '@/modules/public/dal';
import { CampusStatsSection } from './campus-stats-section';
import { ContactSection } from './contact-section';
import { FaqSection } from './faq-section';
import { HeroSection } from './hero-section';
import { NewsSection } from './news-section';
import { ProgramsSection } from './programs-section';
import { PublicFooter } from './public-footer';
import { PublicHeader } from './public-header';
import { WhyChooseUsSection } from './why-choose-us-section';

export interface LandingPageViewProps {
  data: PublicLandingDataDTO;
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
          <ScrollReveal key={section.key}>
            <CampusStatsSection stats={stats} />
          </ScrollReveal>
        );

      case 'PROGRAMS':
        return (
          <ScrollReveal key={section.key}>
            <ProgramsSection
              heading={section.heading ?? 'Programs Built for Curious Young Minds'}
              subtitle={
                section.subtitle ??
                'Age-grouped tracks combining computing foundations, hands-on engineering, and responsible technology.'
              }
              programs={programs}
            />
          </ScrollReveal>
        );

      case 'NEWS':
        return (
          <ScrollReveal key={section.key}>
            <NewsSection
              heading={section.heading ?? 'News, Announcements & Events'}
              subtitle={
                section.subtitle ??
                'Latest campus updates, parent workshops, and upcoming showcases.'
              }
              news={news}
            />
          </ScrollReveal>
        );

      case 'ABOUT_CTA':
        return (
          <WhyChooseUsSection
            key={section.key}
            heading={section.heading?.trim() || settings.aboutHeading}
            introSubtitle={section.subtitle}
            missionBody={settings.aboutBody}
            admissionsCtaLabel={settings.admissionsCtaLabel}
            admissionsCtaUrl={settings.admissionsCtaUrl}
          />
        );

      case 'FAQ':
        return (
          <ScrollReveal key={section.key}>
            <FaqSection
              heading={section.heading}
              subtitle={section.subtitle}
              items={settings.faqItems}
            />
          </ScrollReveal>
        );

      case 'CONTACT':
        return (
          <ScrollReveal key={section.key}>
            <ContactSection
              heading={section.heading}
              subtitle={section.subtitle}
              contactEmail={settings.contactEmail}
            />
          </ScrollReveal>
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

      <PublicHeader
        schoolName={settings.schoolName}
        visibleSectionKeys={mainSections.map((s) => s.key)}
      />

      <main className="flex-1">{mainSections.map((section) => renderSection(section))}</main>

      <ScrollReveal distance="sm">
        <PublicFooter settings={settings} />
      </ScrollReveal>

      <BackToTopButton />
    </div>
  );
}
