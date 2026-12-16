'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight, Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface PublicHeaderProps {
  schoolName: string;
  /** Optional ordered visible landing section keys so header links match live sections */
  visibleSectionKeys?: string[];
}

interface HeaderNavItem {
  sectionKey: string;
  href: string;
  label: string;
}

const SECTION_NAV_MAP: Record<string, HeaderNavItem> = {
  PROGRAMS: { sectionKey: 'PROGRAMS', href: '/#programs', label: 'Programs' },
  NEWS: { sectionKey: 'NEWS', href: '/#news', label: 'News & Events' },
  ABOUT_CTA: { sectionKey: 'ABOUT_CTA', href: '/#about', label: 'Why Us' },
  FAQ: { sectionKey: 'FAQ', href: '/#faq', label: 'FAQ' },
  CONTACT: { sectionKey: 'CONTACT', href: '/#contact', label: 'Contact' },
};

const DEFAULT_NAV_LINKS: HeaderNavItem[] = [
  SECTION_NAV_MAP.PROGRAMS!,
  SECTION_NAV_MAP.NEWS!,
  SECTION_NAV_MAP.ABOUT_CTA!,
  SECTION_NAV_MAP.FAQ!,
  SECTION_NAV_MAP.CONTACT!,
];

export function PublicHeader({ schoolName, visibleSectionKeys }: PublicHeaderProps) {
  const [menuOpen, setMenuOpen] = React.useState(false);

  const navLinks = React.useMemo<HeaderNavItem[]>(() => {
    if (!visibleSectionKeys) return DEFAULT_NAV_LINKS;
    const resolved: HeaderNavItem[] = [];
    for (const key of visibleSectionKeys) {
      const item = SECTION_NAV_MAP[key];
      if (item) resolved.push(item);
    }
    return resolved;
  }, [visibleSectionKeys]);

  React.useEffect(() => {
    if (!menuOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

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
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#040A38] font-mono text-[11px] font-bold text-white"
          >
            BA
          </span>
          <span className="text-[17px] font-bold tracking-[-0.02em] text-[#040A38]">
            {schoolName}
          </span>
        </Link>

        {/* Desktop Hairline Divider Navigation */}
        <div className="hidden h-full items-center lg:flex">
          <nav aria-label="Primary" className="flex h-full items-center">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={(e) => handleSmoothNavClick(e, link.href)}
                className="flex h-full items-center border-l border-[#E2E8F0] px-5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#4B5563] transition-colors hover:bg-[#F4F6FA] hover:text-[#040A38] lg:px-6"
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
              <ArrowRight className="h-3.5 w-3.5 text-white" />
            </Link>
          </div>
        </div>

        {/* Mobile & Tablet Hamburger */}
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Open navigation menu"
          aria-expanded={menuOpen}
          className="rounded-full border-[#E2E8F0] bg-[#F4F6FA] text-[#040A38] lg:hidden"
          onClick={() => setMenuOpen(true)}
        >
          <Menu className="h-5 w-5" />
        </Button>
      </div>

      {/* Right-Side Slide-Over Navigation Drawer */}
      {menuOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
          className="fixed inset-0 z-50 flex justify-end bg-[#040A38]/55 backdrop-blur-xs lg:hidden"
          onClick={() => setMenuOpen(false)}
        >
          <div
            className="animate-drawer-right flex h-full w-[min(320px,85vw)] flex-col border-l border-[#E2E8F0] bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#040A38] font-mono text-[10px] font-bold text-white"
                >
                  BA
                </span>
                <span className="truncate text-sm font-bold text-[#040A38]">Navigation</span>
              </div>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMenuOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E2E8F0] bg-[#F4F6FA] text-[#040A38] transition-colors hover:border-[#040A38] hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Nav Links */}
            <nav aria-label="Mobile" className="flex flex-1 flex-col overflow-y-auto px-5 py-2">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={(e) => handleSmoothNavClick(e, link.href)}
                  className="flex items-center justify-between border-b border-[#F1F5F9] py-4 text-sm font-semibold text-[#040A38] transition-colors hover:text-[#14532D]"
                >
                  <span>{link.label}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#94A3B8]" />
                </Link>
              ))}
            </nav>

            {/* Pinned Bottom Actions */}
            <div className="flex flex-col gap-2.5 border-t border-[#E2E8F0] bg-[#F8FAFC] p-5">
              <Link
                href="/#programs"
                onClick={(e) => handleSmoothNavClick(e, '/#programs')}
                className="inline-flex h-11 w-full items-center justify-center rounded-full bg-[#2ED45A] px-4 text-sm font-bold text-[#040A38] transition-colors hover:bg-[#25BA4D]"
              >
                Explore Programs
              </Link>
              <Link
                href="/admin"
                prefetch={false}
                onClick={() => setMenuOpen(false)}
                className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-[#040A38] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0B1554]"
              >
                Staff CMS
                <ArrowRight className="h-3.5 w-3.5 text-white" />
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
