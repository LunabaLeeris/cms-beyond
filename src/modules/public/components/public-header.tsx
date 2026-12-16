'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight, Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface PublicHeaderProps {
  schoolName: string;
}

const NAV_LINKS = [
  { href: '/#programs', label: 'Programs' },
  { href: '/#news', label: 'News & Events' },
  { href: '/#about', label: 'About' },
  { href: '/#admissions', label: 'Admissions' },
];

export function PublicHeader({ schoolName }: PublicHeaderProps) {
  const [menuOpen, setMenuOpen] = React.useState(false);

  function handleSmoothNavClick(event: React.MouseEvent<HTMLAnchorElement>, href: string) {
    setMenuOpen(false);

    if (typeof window === 'undefined') return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const behavior: ScrollBehavior = prefersReduced ? 'auto' : 'smooth';

    // Brand link: smoothly scroll to top if already on the landing page
    if (href === '/' && window.location.pathname === '/') {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior });
      if (window.location.hash) {
        window.history.pushState(null, '', '/');
      }
      return;
    }

    // Same-page section anchor link (e.g. /#programs, /#news, /#about, /#admissions)
    const hashMatch = href.match(/^\/#(.+)$/);
    if (hashMatch && window.location.pathname === '/') {
      const targetId = hashMatch[1]!;
      const targetEl = document.getElementById(targetId);
      if (targetEl) {
        event.preventDefault();
        targetEl.scrollIntoView({ behavior, block: 'start' });
        window.history.pushState(null, '', `/#${targetId}`);
      }
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-5 lg:h-[76px] lg:px-20">
        {/* Brand */}
        <Link
          href="/"
          onClick={(e) => handleSmoothNavClick(e, '/')}
          className="flex items-center gap-3"
        >
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#040A38] font-mono text-[11px] font-bold text-[#2ED45A]"
          >
            BA
          </span>
          <span className="text-[17px] font-bold tracking-[-0.02em] text-[#040A38]">
            {schoolName}
          </span>
        </Link>

        {/* Desktop Hairline Divider Navigation */}
        <div className="hidden h-full items-center md:flex">
          <nav aria-label="Primary" className="flex h-full items-center">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={(e) => handleSmoothNavClick(e, link.href)}
                className="flex h-full items-center border-l border-[#E2E8F0] px-6 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#4B5563] transition-colors hover:bg-[#F4F6FA] hover:text-[#040A38]"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex h-full items-center border-l border-[#E2E8F0] pl-6">
            <Link
              href="/admin"
              prefetch={false}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-[#040A38] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#0B1554]"
            >
              Staff CMS
              <ArrowRight className="h-3.5 w-3.5 text-[#2ED45A]" />
            </Link>
          </div>
        </div>

        {/* Mobile Hamburger */}
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Open navigation menu"
          aria-expanded={menuOpen}
          className="rounded-full border-[#E2E8F0] bg-[#F4F6FA] text-[#040A38] md:hidden"
          onClick={() => setMenuOpen(true)}
        >
          <Menu className="h-5 w-5" />
        </Button>
      </div>

      {/* Mobile Navigation Drawer */}
      {menuOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
          className="fixed inset-0 z-50 flex items-start justify-center bg-[#040A38]/55 p-4 backdrop-blur-xs md:hidden"
          onClick={() => setMenuOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="text-base font-bold text-[#040A38]">Navigation</span>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMenuOpen(false)}
                className="inline-flex items-center justify-center rounded-full border border-[#E2E8F0] bg-[#F4F6FA] p-2 text-[#040A38] hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav aria-label="Mobile" className="flex flex-col">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={(e) => handleSmoothNavClick(e, link.href)}
                  className="border-b border-[#E2E8F0] px-2 py-3.5 text-sm font-semibold text-[#040A38] hover:bg-[#F4F6FA]"
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            <div className="mt-5 flex flex-col gap-2.5">
              <Link
                href="/#programs"
                onClick={(e) => handleSmoothNavClick(e, '/#programs')}
                className="inline-flex h-11 w-full items-center justify-center rounded-full bg-[#2ED45A] px-4 text-sm font-bold text-[#040A38] hover:bg-[#25BA4D]"
              >
                Explore Programs
              </Link>
              <Link
                href="/admin"
                prefetch={false}
                onClick={() => setMenuOpen(false)}
                className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-[#040A38] px-4 text-sm font-semibold text-white hover:bg-[#0B1554]"
              >
                Staff CMS
                <ArrowRight className="h-3.5 w-3.5 text-[#2ED45A]" />
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
