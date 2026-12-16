'use client';

import Link from 'next/link';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { HeroBackgroundCanvas } from '@/components/shared/hero-background-canvas';
import { ScrollReveal } from '@/components/shared/scroll-reveal';
import { cn } from '@/lib/utils';
import { isSafeUrl } from '@/lib/validation/url';
import { EditorialSplitRow } from './editorial-split-row';

export interface WhyChooseUsSectionProps {
  heading: string;
  introSubtitle?: string | null;
  missionBody: string;
  admissionsCtaLabel: string;
  admissionsCtaUrl: string;
  /** Optional simulated viewport for CMS responsive previews */
  previewViewport?: 'desktop' | 'tablet' | 'mobile';
}

const DEFAULT_INTRO =
  'Beyond AI University started from a simple idea: kids should not just use technology passively. We inspire curious young builders ages 8–18 to look under the hood and create with fresh eyes.';

const VISION_COPY =
  'Our vision is to spark deep curiosity and encourage a science-based, hands-on, and optimistic engineering mindset for every young learner.';

const VALUES_COPY =
  'Our studios center on hands-on craft, rigor, and optimism. In small 12:1 mentor cohorts with zero student tracking cookies, learners wire real circuits, debug together, and discover that a better future is something they can build.';

function CosmicIntroBanner({
  heading,
  intro,
  previewViewport,
}: {
  heading: string;
  intro: string;
  previewViewport?: 'desktop' | 'tablet' | 'mobile';
}) {
  const isMobilePreview = previewViewport === 'mobile';

  return (
    <div className="relative overflow-hidden bg-[#040A38]">
      {/* Deep-space starry backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: 'url(/images/metrics-stars-bg.jpg)' }}
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[#040A38]/35" />

      {/* Subtle twinkling starfield canvas (respects prefers-reduced-motion) */}
      <HeroBackgroundCanvas effect="STARFIELD" density={32} speed={28} opacity={55} tone="LIGHT" />

      {/* Subtle golden-emerald crosshair star accent */}
      <svg
        aria-hidden="true"
        viewBox="0 0 64 64"
        fill="none"
        className="pointer-events-none absolute right-[12%] top-10 hidden h-12 w-12 sm:block"
      >
        <line x1="32" y1="4" x2="32" y2="60" stroke="#FBBF24" strokeWidth="1.5" strokeOpacity="0.7" />
        <line x1="10" y1="32" x2="54" y2="32" stroke="#FBBF24" strokeWidth="1.5" strokeOpacity="0.7" />
        <circle cx="32" cy="32" r="6" fill="#2ED45A" fillOpacity="0.3" />
        <circle cx="32" cy="32" r="3" fill="#FDE68A" />
      </svg>

      <div
        className={cn(
          'relative z-10 mx-auto flex max-w-[780px] flex-col items-center text-center',
          previewViewport
            ? isMobilePreview
              ? 'px-5 py-14'
              : 'px-10 py-20'
            : 'px-5 py-16 sm:px-10 lg:py-24',
        )}
      >
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#2ED45A]">
          Our Philosophy &bull; Ages 8–18
        </p>
        <h2
          className={cn(
            'mt-3 font-bold tracking-[-0.025em] text-white',
            isMobilePreview ? 'text-4xl leading-[1.1]' : 'text-4xl leading-[1.1] sm:text-[56px]',
          )}
        >
          {heading}
        </h2>
        <p className="mt-4 max-w-[600px] text-[15px] leading-[1.7] text-[#E2E8F0] sm:text-base">
          {intro}
        </p>
        <span aria-hidden="true" className="mt-6 inline-flex text-[#2ED45A]">
          <ArrowDown className="h-5 w-5" />
        </span>
      </div>
    </div>
  );
}

function SafeAdmissionsCta({
  label,
  href,
  isPreview,
}: {
  label: string;
  href: string;
  isPreview: boolean;
}) {
  const safeHref = href && isSafeUrl(href) ? href.trim() : '#programs';
  const isExternal = safeHref.startsWith('http://') || safeHref.startsWith('https://');
  const className =
    'inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#2ED45A] px-6 text-sm font-bold text-[#040A38] transition-colors hover:bg-[#25BA4D]';

  if (isPreview) {
    return (
      <span className={className}>
        {label}
        <ArrowRight className="h-4 w-4" />
      </span>
    );
  }

  const trackingProps = {
    'data-analytics-click': 'true',
    'data-analytics-type': 'LANDING',
    'data-analytics-slug': 'admissions-cta',
    'data-analytics-path': '/',
  };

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
        <ArrowRight className="h-4 w-4" />
      </a>
    );
  }

  return (
    <Link href={safeHref} className={className} {...trackingProps}>
      {label}
      <ArrowRight className="h-4 w-4" />
    </Link>
  );
}

export function WhyChooseUsSection({
  heading,
  introSubtitle,
  missionBody,
  admissionsCtaLabel,
  admissionsCtaUrl,
  previewViewport,
}: WhyChooseUsSectionProps) {
  const isPreview = Boolean(previewViewport);
  const displayHeading = heading.trim() || 'Why choose us';
  const displayIntro = introSubtitle?.trim() || DEFAULT_INTRO;
  const displayMission =
    missionBody.trim() ||
    'We exist to make critical computing, autonomous robotics, and ethical technology joyful and approachable for ages 8–18—regardless of prior coding background.';
  const displayCta = admissionsCtaLabel.trim() || 'Explore Admissions';

  return (
    <section id="about" data-section-key="ABOUT_CTA" className="bg-white">
      <div id="admissions">
        <ScrollReveal disabled={isPreview}>
          <CosmicIntroBanner
            heading={displayHeading}
            intro={displayIntro}
            previewViewport={previewViewport}
          />
        </ScrollReveal>

        {/* Row 1 — Vision (Text Left, Floating Isometric Illustration Right) */}
        <ScrollReveal disabled={isPreview}>
          <EditorialSplitRow
            title="Vision"
            body={VISION_COPY}
            imageUrl="/images/why-vision-studio.jpg"
            imageAlt="Isometric robotics wheel, glowing emerald microchip, and miniature robotic arm on a studio platform"
            imagePosition="right"
            imagePresentation="floating"
            imageBackgroundClass="bg-white"
            previewViewport={previewViewport}
          />
        </ScrollReveal>

        {/* Row 2 — Mission (Full-Bleed Cosmic Arc Left, Text Right) */}
        <ScrollReveal disabled={isPreview}>
          <EditorialSplitRow
            title="Mission"
            body={displayMission}
            imageUrl="/images/why-mission-arc.png"
            imageAlt="Luminous emerald orbital arc with an explorer craft gliding across deep space"
            imagePosition="left"
            imagePresentation="full-bleed"
            imageBackgroundClass="bg-[#040A38]"
            previewViewport={previewViewport}
          />
        </ScrollReveal>

        {/* Row 3 — Values (Text Left + Admissions CTA, Full-Bleed Sky Illustration Right) */}
        <ScrollReveal disabled={isPreview}>
          <EditorialSplitRow
            title="Values"
            body={VALUES_COPY}
            imageUrl="/images/why-values-birds.png"
            imageAlt="Two minimalist geometric birds working together to lift a glowing emerald cube"
            imagePosition="right"
            imagePresentation="full-bleed"
            imageBackgroundClass="bg-[#7DD3FC]"
            action={
              <SafeAdmissionsCta
                label={displayCta}
                href={admissionsCtaUrl}
                isPreview={isPreview}
              />
            }
            previewViewport={previewViewport}
          />
        </ScrollReveal>
      </div>
    </section>
  );
}
