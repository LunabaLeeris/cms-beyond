'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
  distance?: 'sm' | 'md';
  disabled?: boolean;
}

/**
 * Lightweight, zero-dependency scroll-into-view reveal animation.
 * - Immediately visible during SSR, inside preview canvases, or when prefers-reduced-motion is set.
 * - Elements already inside the initial viewport stay visible with zero flash.
 * - Elements below the fold glide smoothly into view once when scrolled into range.
 */
export function ScrollReveal({
  children,
  className,
  delayMs = 0,
  distance = 'md',
  disabled = false,
}: ScrollRevealProps) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = React.useState<'visible' | 'hidden' | 'revealed'>('visible');

  React.useEffect(() => {
    if (disabled) {
      setPhase('visible');
      return;
    }

    const el = ref.current;
    if (!el || typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      return;
    }

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.94) {
      return;
    }

    setPhase('hidden');

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setPhase('revealed');
            observer.disconnect();
            break;
          }
        }
      },
      {
        threshold: 0.06,
        rootMargin: '0px 0px -48px 0px',
      },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [disabled]);

  const offsetClass = distance === 'sm' ? 'translate-y-5' : 'translate-y-8';

  return (
    <div
      ref={ref}
      style={
        phase === 'revealed' && delayMs > 0
          ? { transitionDelay: `${delayMs}ms` }
          : undefined
      }
      className={cn(
        phase === 'hidden' && `opacity-0 ${offsetClass}`,
        phase === 'revealed' &&
          'opacity-100 translate-y-0 transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[opacity,transform]',
        className,
      )}
    >
      {children}
    </div>
  );
}
