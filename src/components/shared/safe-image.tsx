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
 * Renders validated http(s) or relative images with a clean fallback frame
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
          'relative flex items-center justify-center overflow-hidden rounded-lg border border-zinc-300 bg-zinc-200',
          className,
        )}
      >
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full text-zinc-300"
          preserveAspectRatio="none"
          viewBox="0 0 100 100"
        >
          <line x1="0" y1="0" x2="100" y2="100" stroke="currentColor" strokeWidth="0.8" />
          <line x1="100" y1="0" x2="0" y2="100" stroke="currentColor" strokeWidth="0.8" />
        </svg>
        <span className="relative z-10 rounded-md border border-zinc-300 bg-white px-2.5 py-1 text-xs font-medium text-zinc-500">
          {placeholderLabel}
        </span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-lg border border-zinc-300 bg-zinc-100',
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
