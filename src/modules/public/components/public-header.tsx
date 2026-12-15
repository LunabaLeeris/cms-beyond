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

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-300 bg-white">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between px-5 py-4 lg:px-20">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-md bg-zinc-900 text-xs font-bold text-white"
          >
            BA
          </span>
          <span className="text-base font-bold text-zinc-900">{schoolName}</span>
        </Link>

        {/* Desktop Anchor Links */}
        <nav aria-label="Primary" className="hidden items-center gap-7 md:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-zinc-600 transition-colors hover:text-zinc-900"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-2.5 md:flex">
          <Link
            href="/admin/login"
            className="inline-flex h-10 items-center gap-1 rounded-md px-4 text-sm font-semibold text-zinc-900 hover:bg-zinc-100"
          >
            Staff Portal
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/#programs"
            className="inline-flex h-10 items-center justify-center rounded-md bg-zinc-900 px-4 text-sm font-semibold text-white hover:bg-zinc-800"
          >
            Explore Tracks
          </Link>
        </div>

        {/* Mobile Hamburger */}
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Open navigation menu"
          aria-expanded={menuOpen}
          className="md:hidden"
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
          className="fixed inset-0 z-50 flex items-start justify-center bg-zinc-900/40 p-4 md:hidden"
          onClick={() => setMenuOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-xl border border-zinc-500 bg-white p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="text-base font-bold text-zinc-900">Navigation</span>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMenuOpen(false)}
                className="inline-flex items-center justify-center rounded-md border border-zinc-300 bg-zinc-100 px-2.5 py-1.5 text-xs font-bold text-zinc-900 hover:bg-zinc-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav aria-label="Mobile" className="flex flex-col">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="border-b border-zinc-200 px-2 py-3 text-[15px] font-medium text-zinc-900 hover:bg-zinc-50"
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            <div className="mt-5 flex flex-col gap-2.5">
              <Link
                href="/#programs"
                onClick={() => setMenuOpen(false)}
                className="inline-flex h-10 w-full items-center justify-center rounded-md bg-zinc-900 px-4 text-sm font-semibold text-white hover:bg-zinc-800"
              >
                Explore Tracks
              </Link>
              <Link
                href="/admin/login"
                onClick={() => setMenuOpen(false)}
                className="inline-flex h-10 w-full items-center justify-center gap-1 rounded-md border border-zinc-600 bg-white px-4 text-sm font-semibold text-zinc-900 hover:bg-zinc-50"
              >
                Staff Portal
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
