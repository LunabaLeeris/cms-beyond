'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import { isSafeUrl } from '@/lib/validation/url';

export interface SafeImageProps {
  src?: string | null;
  alt: string;
  placeholderLabel?: string;
  className?: string;
}

/**
 * Renders validated http(s) or relative images with a clean branded fallback frame
 * if the URL is empty, unsafe, or fails to load.
 */
export function SafeImage({
  src,
  alt,
  placeholderLabel = 'Campus Image',
  className,
}: SafeImageProps) {
  const [hasError, setHasError] = React.useState(false);

  React.useEffect(() => {
    setHasError(false);
  }, [src]);

  const validSrc = src && isSafeUrl(src) && !src.startsWith('#') ? src : null;

  if (!validSrc || hasError) {
    return (
      <div
        role="img"
        aria-label={alt || placeholderLabel}
        className={cn(
          'relative flex items-center justify-center overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F4F6FA]',
          className,
        )}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, #CBD5E1 1px, transparent 0)',
            backgroundSize: '20px 20px',
          }}
        />
        <span className="relative z-10 rounded-full border border-[#E2E8F0] bg-white/95 px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#4B5563]">
          {placeholderLabel}
        </span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F4F6FA]',
        className,
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={validSrc}
        alt={alt}
        onError={() => setHasError(true)}
        className="h-full w-full object-cover"
      />
    </div>
  );
}
