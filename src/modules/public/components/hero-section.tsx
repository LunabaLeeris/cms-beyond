'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { HeroBackgroundCanvas } from '@/components/shared/hero-background-canvas';
import { TwinkleText } from '@/components/shared/twinkle-text';
import { HeroBottomDivider } from './hero-bottom-divider';
import { SafeImage } from '@/components/shared/safe-image';
import { cn } from '@/lib/utils';
import { isSafeUrl } from '@/lib/validation/url';
import {
  parseHeroConfig,
  resolveHeroTextTone,
  type HeroConfig,
  type HeroImageStyle,
  type HeroSlot,
} from '@/modules/settings/hero-config';

export interface HeroSectionProps {
  schoolName: string;
  eyebrow: string | null;
  headline: string;
  subheadline: string;
  primaryCtaLabel: string;
  primaryCtaUrl: string;
  secondaryCtaLabel: string | null;
  secondaryCtaUrl: string | null;
  imageUrl: string | null;
  imageAlt: string | null;
  heroConfig?: HeroConfig | null;
  /**
   * When set (e.g. inside CMS responsive previews), layout responds to the simulated
   * viewport rather than the host browser window width and links render as non-navigating spans.
   */
  previewViewport?: 'desktop' | 'tablet' | 'mobile';
  /** Compact scale for the inline mini preview card inside Hero Studio */
  miniPreview?: boolean;
}

function getSafeHref(url: string | null | undefined, fallback = '#programs'): string {
  if (url && isSafeUrl(url)) {
    return url.trim();
  }
  return fallback;
}

function HeroCtaButton({
  href,
  label,
  variant,
  isLightTone,
  isPreview,
  compact,
  analyticsSlug,
}: {
  href: string;
  label: string;
  variant: 'primary' | 'secondary';
  isLightTone: boolean;
  isPreview: boolean;
  compact: boolean;
  analyticsSlug: string;
}) {
  const safeHref = getSafeHref(href);
  const isExternal = safeHref.startsWith('http://') || safeHref.startsWith('https://');

  const className = cn(
    'inline-flex items-center justify-center gap-2 rounded-full font-bold transition-colors',
    compact ? 'h-9 px-4 text-xs' : 'h-12 px-7 text-[15px]',
    variant === 'primary'
      ? 'bg-[#2ED45A] text-[#040A38] hover:bg-[#25BA4D]'
      : isLightTone
        ? 'border border-white/25 bg-[#0B1554]/80 font-semibold text-white hover:border-white/45 hover:bg-[#0B1554]'
        : 'border border-[#040A38]/25 bg-white font-semibold text-[#040A38] hover:bg-[#F4F6FA]',
  );

  const content = (
    <>
      <span>{label}</span>
      {variant === 'primary' ? (
        <ArrowRight className={cn(compact ? 'h-3.5 w-3.5' : 'h-4 w-4')} />
      ) : null}
    </>
  );

  if (isPreview) {
    return <span className={className}>{content}</span>;
  }

  const trackingProps = {
    'data-analytics-click': 'true',
    'data-analytics-type': 'LANDING',
    'data-analytics-slug': analyticsSlug,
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
        {content}
      </a>
    );
  }

  return (
    <Link href={safeHref} className={className} {...trackingProps}>
      {content}
    </Link>
  );
}

function HeroMediaDisplay({
  src,
  alt,
  imageStyle,
  isLightTone,
  isMobile,
  miniPreview,
}: {
  src: string | null;
  alt: string;
  imageStyle: HeroImageStyle;
  isLightTone: boolean;
  isMobile: boolean;
  miniPreview: boolean;
}) {
  const heightClass = miniPreview
    ? 'h-[150px]'
    : isMobile
      ? 'h-[230px]'
      : 'h-[320px] lg:h-[400px]';

  if (imageStyle === 'CIRCLE') {
    const circleSize = miniPreview
      ? 'h-[148px] w-[148px]'
      : isMobile
        ? 'h-[220px] w-[220px]'
        : 'h-[320px] w-[320px] lg:h-[360px] lg:w-[360px]';

    return (
      <div className="flex w-full items-center justify-center">
        <SafeImage
          src={src}
          alt={alt}
          placeholderLabel="Hero Featured Image"
          className={cn(
            circleSize,
            'rounded-full ring-2 ring-[#2ED45A]/70',
            isLightTone ? 'border-white/20 bg-[#0B1554]' : 'border-slate-200 bg-slate-100',
          )}
        />
      </div>
    );
  }

  const styleClasses: Record<Exclude<HeroImageStyle, 'CIRCLE'>, string> = {
    BORDERED: cn(
      'rounded-2xl border p-1.5',
      isLightTone
        ? 'border-white/20 bg-[#0B1554]/70'
        : 'border-[#CBD5E1] bg-white shadow-sm',
    ),
    BORDERLESS: 'rounded-xl border-0',
    FLOATING: cn(
      'rounded-2xl border shadow-2xl',
      isLightTone
        ? 'border-white/20 bg-[#0B1554]/80 shadow-black/50'
        : 'border-slate-200 bg-white shadow-slate-900/15',
    ),
  };

  return (
    <div className={cn('w-full overflow-hidden', styleClasses[imageStyle])}>
      <SafeImage
        src={src}
        alt={alt}
        placeholderLabel="Hero Featured Image"
        className={cn(
          heightClass,
          'w-full border-0',
          imageStyle === 'BORDERED' ? 'rounded-xl' : 'rounded-none',
          isLightTone ? 'bg-[#0B1554] text-slate-300' : 'bg-[#F4F6FA] text-slate-500',
        )}
      />
    </div>
  );
}

export function HeroSection({
  schoolName,
  eyebrow,
  headline,
  subheadline,
  primaryCtaLabel,
  primaryCtaUrl,
  secondaryCtaLabel,
  secondaryCtaUrl,
  imageUrl,
  imageAlt,
  heroConfig,
  previewViewport,
  miniPreview = false,
}: HeroSectionProps) {
  const config = parseHeroConfig(heroConfig);
  const resolvedTone = resolveHeroTextTone(config);
  const isLightTone = resolvedTone === 'LIGHT';
  const isPreview = Boolean(previewViewport) || miniPreview;
  const isMobile = previewViewport === 'mobile';
  const isDesktopPreview = previewViewport === 'desktop';

  const hasSafeBgImage =
    config.bgType === 'IMAGE' && Boolean(config.bgImageUrl && isSafeUrl(config.bgImageUrl));

  const heightClasses = miniPreview
    ? config.height === 'COMPACT'
      ? 'min-h-[210px] py-5'
      : config.height === 'STANDARD'
        ? 'min-h-[260px] py-7'
        : 'min-h-[320px] py-9'
    : previewViewport
      ? config.height === 'COMPACT'
        ? isMobile
          ? 'min-h-[340px] py-10'
          : 'min-h-[380px] py-12'
        : config.height === 'STANDARD'
          ? isMobile
            ? 'min-h-[450px] py-12'
            : 'min-h-[520px] py-16'
          : isMobile
            ? 'min-h-[560px] py-14'
            : 'min-h-[640px] py-20'
      : config.height === 'COMPACT'
        ? 'py-12 lg:py-16'
        : config.height === 'STANDARD'
          ? 'min-h-[520px] py-16 lg:min-h-[600px] lg:py-20'
          : 'min-h-[calc(100svh-104px)] py-14 lg:min-h-[calc(100svh-116px)] lg:py-20';

  const isCentered = config.textAlign === 'CENTER';

  const headlineClasses = miniPreview
    ? config.headlineScale === 'DISPLAY'
      ? 'text-xl leading-tight'
      : 'text-lg leading-snug'
    : previewViewport
      ? isMobile
        ? config.headlineScale === 'DISPLAY'
          ? 'text-[30px] leading-[1.15]'
          : 'text-2xl leading-[1.2]'
        : config.headlineScale === 'DISPLAY'
          ? 'text-[46px] leading-[1.12]'
          : 'text-4xl leading-[1.18]'
      : config.headlineScale === 'DISPLAY'
        ? 'text-[34px] leading-[1.14] sm:text-5xl lg:text-[56px] lg:leading-[1.12]'
        : 'text-3xl leading-[1.18] sm:text-4xl lg:text-[44px] lg:leading-[1.16]';

  const renderTextColumn = () => (
    <div
      className={cn(
        'flex flex-col',
        miniPreview ? 'gap-2.5' : 'gap-5 lg:gap-6',
        isCentered ? 'items-center text-center' : 'items-start text-left',
      )}
    >
      {eyebrow?.trim() ? (
        <span
          className={cn(
            'inline-flex items-center gap-2 rounded-full border font-mono font-bold uppercase tracking-[0.08em]',
            miniPreview ? 'px-2.5 py-1 text-[8px]' : 'px-3.5 py-1.5 text-[11px]',
            isLightTone
              ? 'border-white/15 bg-[#0B1554]/85 text-[#2ED45A]'
              : 'border-[#E2E8F0] bg-[#ECFDF5] text-[#14532D]',
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              'rounded-full bg-[#2ED45A]',
              miniPreview ? 'h-1.5 w-1.5' : 'h-1.5 w-1.5',
            )}
          />
          {eyebrow}
        </span>
      ) : null}

      <h1
        className={cn(
          'font-bold tracking-[-0.025em]',
          headlineClasses,
          isLightTone ? 'text-white' : 'text-[#040A38]',
        )}
      >
        <TwinkleText
          text={headline.trim() || 'Preparing kids to thrive in a tech world beyond AI.'}
          tone={resolvedTone}
          compact={miniPreview}
        />
      </h1>

      <p
        className={cn(
          'max-w-[590px]',
          miniPreview
            ? 'text-[11px] leading-4'
            : isMobile
              ? 'text-[15px] leading-6'
              : 'text-base leading-7 lg:text-[18px] lg:leading-[1.6]',
          isLightTone ? 'text-slate-200/90' : 'text-[#4B5563]',
        )}
      >
        <TwinkleText
          text={
            subheadline.trim() ||
            'Hands-on pathways in critical computing, robotics, hardware circuits, and ethical technology.'
          }
          tone={resolvedTone}
          compact={miniPreview}
        />
      </p>

      <div
        className={cn(
          'flex flex-wrap gap-3',
          miniPreview ? 'pt-0.5' : 'pt-1',
          isCentered ? 'justify-center' : 'justify-start',
          isMobile
            ? 'w-full flex-col [&>*]:w-full'
            : 'w-full flex-col sm:w-auto sm:flex-row',
        )}
      >
        <HeroCtaButton
          href={primaryCtaUrl}
          label={primaryCtaLabel.trim() || 'Explore programs'}
          variant="primary"
          isLightTone={isLightTone}
          isPreview={isPreview}
          compact={miniPreview}
          analyticsSlug="hero-primary-cta"
        />
        {secondaryCtaLabel?.trim() ? (
          <HeroCtaButton
            href={secondaryCtaUrl || '#news'}
            label={secondaryCtaLabel}
            variant="secondary"
            isLightTone={isLightTone}
            isPreview={isPreview}
            compact={miniPreview}
            analyticsSlug="hero-secondary-cta"
          />
        ) : null}
      </div>

      {!miniPreview ? (
        <p
          className={cn(
            'font-mono text-xs font-medium',
            isLightTone ? 'text-slate-400' : 'text-[#4B5563]',
          )}
        >
          Zero student tracking cookies • Small 12:1 mentor-led studios
        </p>
      ) : null}
    </div>
  );

  const renderSlot = (slot: HeroSlot, slotKey: string) => {
    if (slot === 'TEXT') {
      return <div key={slotKey}>{renderTextColumn()}</div>;
    }
    if (slot === 'IMAGE') {
      return (
        <div key={slotKey} className="w-full">
          <HeroMediaDisplay
            src={imageUrl}
            alt={imageAlt?.trim() || schoolName}
            imageStyle={config.imageStyle}
            isLightTone={isLightTone}
            isMobile={isMobile}
            miniPreview={miniPreview}
          />
        </div>
      );
    }
    if (isPreview && !isDesktopPreview) {
      return null;
    }
    return (
      <div
        key={slotKey}
        aria-hidden="true"
        className={isPreview ? 'block' : 'hidden lg:block'}
      />
    );
  };

  // Resolve active slots cleanly so empty columns never break 1-column layouts
  const isTwoCol = config.columns === 2;
  const effectiveLeft: HeroSlot =
    config.leftSlot === 'NONE' && config.rightSlot === 'NONE' ? 'TEXT' : config.leftSlot;
  const effectiveRight: HeroSlot = config.rightSlot;

  const gridClass = miniPreview
    ? isDesktopPreview && isTwoCol
      ? 'grid-cols-2 gap-5'
      : 'grid-cols-1 gap-4'
    : previewViewport
      ? isDesktopPreview && isTwoCol
        ? 'grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] gap-12'
        : 'grid-cols-1 gap-8'
      : isTwoCol
        ? 'grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:gap-16'
        : 'grid-cols-1 gap-8';

  const containerPadding = miniPreview
    ? 'px-5'
    : previewViewport
      ? isMobile
        ? 'px-5'
        : 'px-10'
      : 'px-5 lg:px-20';

  const hasDivider = config.bottomDivider !== 'NONE';

  return (
    <section
      data-section-key="HERO"
      data-hero-height={config.height}
      data-hero-columns={String(config.columns)}
      data-hero-bg-type={config.bgType}
      data-hero-effect={config.bgEffect}
      data-hero-divider={config.bottomDivider}
      style={{ backgroundColor: config.bgColor }}
      className={cn(
        'relative flex w-full flex-col justify-center overflow-hidden',
        heightClasses,
        hasDivider && (miniPreview ? 'pb-10' : 'pb-24 lg:pb-28'),
      )}
    >
      {/* Background Image Layer (Validated safe URL only) */}
      {hasSafeBgImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={config.bgImageUrl ?? ''}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right-bottom"
        />
      ) : null}

      {/* Readability Tint Overlay */}
      {config.bgOverlayOpacity > 0 ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundColor: isLightTone ? '#040A38' : '#FFFFFF',
            opacity: config.bgOverlayOpacity / 100,
          }}
        />
      ) : null}

      {/* CSP-Safe Animated Canvas Effects Engine */}
      <HeroBackgroundCanvas
        effect={config.bgEffect}
        density={config.bgEffectDensity}
        speed={config.bgEffectSpeed}
        opacity={config.bgEffectOpacity}
        tone={resolvedTone}
      />

      {/* Foreground Hero Content */}
      <div
        className={cn(
          'relative z-10 mx-auto w-full max-w-[1440px]',
          containerPadding,
        )}
      >
        {isTwoCol ? (
          <div className={cn('grid items-center', gridClass)}>
            {renderSlot(effectiveLeft, 'left')}
            {renderSlot(effectiveRight, 'right')}
          </div>
        ) : (
          <div
            className={cn(
              'mx-auto flex flex-col gap-8',
              isCentered ? 'max-w-3xl items-center' : 'max-w-3xl items-start',
            )}
          >
            {effectiveLeft === 'IMAGE' ? (
              <HeroMediaDisplay
                src={imageUrl}
                alt={imageAlt?.trim() || schoolName}
                imageStyle={config.imageStyle}
                isLightTone={isLightTone}
                isMobile={isMobile}
                miniPreview={miniPreview}
              />
            ) : (
              renderTextColumn()
            )}
            {effectiveRight === 'IMAGE' && effectiveLeft !== 'IMAGE' ? (
              <HeroMediaDisplay
                src={imageUrl}
                alt={imageAlt?.trim() || schoolName}
                imageStyle={config.imageStyle}
                isLightTone={isLightTone}
                isMobile={isMobile}
                miniPreview={miniPreview}
              />
            ) : null}
          </div>
        )}
      </div>

      {/* Full-Screen Scroll Cue */}
      {config.showScrollCue && config.height === 'FULLSCREEN' && !miniPreview ? (
        <div
          className={cn(
            'relative z-10 mt-10 flex justify-center lg:absolute lg:inset-x-0 lg:mt-0',
            hasDivider ? 'lg:bottom-20' : 'lg:bottom-6',
          )}
        >
          {isPreview ? (
            <span
              className={cn(
                'inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em]',
                isLightTone ? 'text-slate-300/80' : 'text-slate-500',
              )}
            >
              Scroll to explore campus
              <ArrowDown className="h-3 w-3" />
            </span>
          ) : (
            <a
              href="#programs"
              className={cn(
                'inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] transition-opacity hover:opacity-100',
                isLightTone ? 'text-slate-300/80' : 'text-slate-500',
              )}
            >
              Scroll to explore campus
              <ArrowDown className="h-3 w-3" />
            </a>
          )}
        </div>
      ) : null}

      {/* Optional Curvy / Wavy Bottom Edge Divider */}
      <HeroBottomDivider
        variant={config.bottomDivider}
        miniPreview={miniPreview}
        isMobile={isMobile}
      />
    </section>
  );
}
