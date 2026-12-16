import { cn } from '@/lib/utils';

export type BrandLogoVariant = 'navy' | 'signal' | 'white';
export type BrandLogoSize = 'sm' | 'md' | 'lg';

export interface BrandLogoMarkProps {
  variant?: BrandLogoVariant;
  size?: BrandLogoSize;
  className?: string;
}

const SIZE_CLASSES: Record<BrandLogoSize, string> = {
  sm: 'h-7 w-7 p-1',
  md: 'h-8 w-8 p-1',
  lg: 'h-9 w-9 p-1.5',
};

const VARIANT_STYLES: Record<
  BrandLogoVariant,
  { container: string; rocket: string; porthole: string }
> = {
  navy: {
    container: 'bg-[#040A38]',
    rocket: '#FFFFFF',
    porthole: '#040A38',
  },
  signal: {
    container: 'bg-[#2ED45A]',
    rocket: '#040A38',
    porthole: '#2ED45A',
  },
  white: {
    container: 'bg-white border border-[#E2E8F0]',
    rocket: '#040A38',
    porthole: '#FFFFFF',
  },
};

/**
 * Minimal geometric Orbital Launch rocket emblem for Beyond AI University.
 */
export function BrandLogoMark({
  variant = 'navy',
  size = 'md',
  className,
}: BrandLogoMarkProps) {
  const palette = VARIANT_STYLES[variant];

  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full',
        SIZE_CLASSES[size],
        palette.container,
        className,
      )}
    >
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full"
      >
        <path
          d="M24.8 7.2C20.2 7.2 15.7 9.1 12.6 12.2L9.4 15.4L16.6 22.6L19.8 19.4C22.9 16.3 24.8 11.8 24.8 7.2Z"
          fill={palette.rocket}
        />
        <path
          d="M11.6 13.2L7.4 13.8C6.9 13.9 6.7 14.5 7 14.9L9.8 17.7L11.6 13.2Z"
          fill={palette.rocket}
        />
        <path
          d="M18.8 20.4L14.3 22.2L17.1 25C17.5 25.3 18.1 25.1 18.2 24.6L18.8 20.4Z"
          fill={palette.rocket}
        />
        <circle cx="18.2" cy="13.8" r="2.1" fill={palette.porthole} />
        <path
          d="M10.4 21.6C8.8 21.8 7.5 23.1 7.2 24.8C8.9 24.5 10.2 23.2 10.4 21.6Z"
          fill={palette.rocket}
        />
      </svg>
    </span>
  );
}
