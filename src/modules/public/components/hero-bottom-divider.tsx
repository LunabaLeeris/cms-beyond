import { cn } from '@/lib/utils';
import type { HeroBottomDivider } from '@/modules/settings/hero-config';

export interface HeroBottomDividerProps {
  variant: HeroBottomDivider;
  fillColor?: string;
  miniPreview?: boolean;
  isMobile?: boolean;
}

/**
 * Crisp responsive SVG bottom edge separator between the Hero section and the page below.
 * Uses preserveAspectRatio="none" and -bottom-px to avoid subpixel seams at any viewport width.
 */
export function HeroBottomDivider({
  variant,
  fillColor = '#FFFFFF',
  miniPreview = false,
  isMobile = false,
}: HeroBottomDividerProps) {
  if (variant === 'NONE') return null;

  const heightClass = miniPreview
    ? 'h-6'
    : isMobile
      ? 'h-10'
      : 'h-12 sm:h-16 lg:h-[76px]';

  return (
    <div
      aria-hidden="true"
      data-hero-divider-svg={variant}
      className="pointer-events-none absolute inset-x-0 -bottom-px z-20 w-full overflow-hidden leading-none"
    >
      <svg
        viewBox="0 0 1440 100"
        preserveAspectRatio="none"
        className={cn('block w-full', heightClass)}
      >
        {variant === 'WAVE' ? (
          <path
            d="M0,48 C260,104 560,4 880,52 C1140,92 1320,68 1440,36 L1440,100 L0,100 Z"
            fill={fillColor}
          />
        ) : null}

        {variant === 'LAYERED_WAVE' ? (
          <>
            <path
              d="M0,34 C300,98 620,2 960,48 C1180,78 1340,56 1440,26 L1440,100 L0,100 Z"
              fill={fillColor}
              fillOpacity="0.24"
            />
            <path
              d="M0,56 C280,104 600,18 920,62 C1160,94 1330,72 1440,46 L1440,100 L0,100 Z"
              fill={fillColor}
            />
          </>
        ) : null}

        {variant === 'CURVE' ? (
          <path
            d="M0,22 Q720,108 1440,22 L1440,100 L0,100 Z"
            fill={fillColor}
          />
        ) : null}

        {variant === 'SLANT' ? (
          <path d="M0,84 L1440,16 L1440,100 L0,100 Z" fill={fillColor} />
        ) : null}
      </svg>
    </div>
  );
}
