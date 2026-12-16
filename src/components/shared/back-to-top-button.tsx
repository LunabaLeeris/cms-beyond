'use client';

import * as React from 'react';
import { ArrowUp } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface BackToTopButtonProps {
  /** Scroll distance in pixels before showing the button */
  threshold?: number;
}

export function BackToTopButton({ threshold = 480 }: BackToTopButtonProps) {
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    function handleScroll() {
      setVisible(window.scrollY > threshold);
    }

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [threshold]);

  function handleBackToTop() {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
  }

  return (
    <button
      type="button"
      onClick={handleBackToTop}
      aria-label="Go back up"
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
      className={cn(
        'fixed bottom-6 right-5 z-40 inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#040A38] px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-[#040A38]/20 transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#0B1554] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#040A38] focus-visible:ring-offset-2 sm:right-8',
        visible
          ? 'translate-y-0 opacity-100'
          : 'pointer-events-none translate-y-3 opacity-0',
      )}
    >
      <ArrowUp className="h-3.5 w-3.5 text-white" />
      <span>Go back up</span>
    </button>
  );
}
