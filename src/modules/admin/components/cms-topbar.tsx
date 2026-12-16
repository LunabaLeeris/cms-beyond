'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, Loader2, Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface CmsTopbarProps {
  activePathnameOverride?: string | null;
  navigationStatus?: string | null;
  onOpenMobileMenu?: () => void;
}

const ROUTE_META: Array<{ match: string; title: string; subtitle?: string }> = [
  {
    match: '/admin/analytics',
    title: 'Overview & Analytics',
  },
  {
    match: '/admin/sections',
    title: 'Landing Sections',
    subtitle: 'Toggle visibility, reorder sections, and edit headlines live',
  },
  {
    match: '/admin/settings',
    title: 'Site, Hero & FAQ',
    subtitle: 'Branding, Hero Studio canvas, Campus Metrics, and FAQ Accordion',
  },
  {
    match: '/admin/programs',
    title: 'Programs',
    subtitle: 'Age-grouped learning tracks, curriculum Markdown, and cohort metadata',
  },
  {
    match: '/admin/news',
    title: 'News & Events',
    subtitle: 'Campus announcements, workshops, and upcoming showcases',
  },
  {
    match: '/admin/media',
    title: 'Media Library',
    subtitle: 'Cloud-style asset gallery with folder organization',
  },
  {
    match: '/admin/users',
    title: 'Staff Users',
    subtitle: 'Role-based access control (ADMIN & EDITOR)',
  },
  {
    match: '/admin/audit',
    title: 'Audit Log',
    subtitle: 'Read-only security and content activity ledger',
  },
  {
    match: '/admin',
    title: 'Overview & Analytics',
  },
];

export function CmsTopbar({
  activePathnameOverride = null,
  navigationStatus = null,
  onOpenMobileMenu,
}: CmsTopbarProps) {
  const currentPathname = usePathname();
  const pathname = activePathnameOverride ?? currentPathname;
  const activeRoute =
    ROUTE_META.find((r) => pathname === r.match || pathname.startsWith(`${r.match}/`)) ??
    ROUTE_META[ROUTE_META.length - 1]!;

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-[#E2E8F0] bg-white px-5 py-4 lg:px-8">
      <div className="flex items-center gap-3">
        {onOpenMobileMenu ? (
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Open CMS sidebar"
            onClick={onOpenMobileMenu}
            className="rounded-xl border-[#E2E8F0] bg-[#F4F6FA] text-[#040A38] lg:hidden"
          >
            <Menu className="h-4 w-4" />
          </Button>
        ) : null}
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-bold leading-7 tracking-[-0.02em] text-[#040A38]">
              {activeRoute.title}
            </h1>
            {navigationStatus ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CBD5E1] bg-[#F4F6FA] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-[#040A38]">
                <Loader2 className="h-3 w-3 animate-spin text-[#040A38]" />
                {navigationStatus}
              </span>
            ) : null}
          </div>
          {activeRoute.subtitle ? (
            <p className="mt-0.5 text-xs text-[#64748B]">{activeRoute.subtitle}</p>
          ) : null}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#040A38] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0B1554]"
        >
          View Public Site
          <ArrowUpRight className="h-3.5 w-3.5 text-white" />
        </Link>
      </div>
    </header>
  );
}
