'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, Loader2, Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface CmsTopbarProps {
  activePathnameOverride?: string | null;
  navigationStatus?: string | null;
  onOpenMobileMenu?: () => void;
}

const ROUTE_META: Array<{ match: string; title: string }> = [
  { match: '/admin/analytics', title: 'Analytics' },
  { match: '/admin/sections', title: 'Landing Sections' },
  { match: '/admin/settings', title: 'Site, Hero & Stats' },
  { match: '/admin/programs', title: 'Programs' },
  { match: '/admin/news', title: 'News & Events' },
  { match: '/admin/media', title: 'Media Library' },
  { match: '/admin/users', title: 'Staff Users' },
  { match: '/admin/audit', title: 'Audit Log' },
  { match: '/admin', title: 'Dashboard' },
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
    <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-zinc-300 bg-white px-5 py-4 lg:px-8">
      <div className="flex items-center gap-3">
        {onOpenMobileMenu ? (
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Open CMS sidebar"
            onClick={onOpenMobileMenu}
            className="lg:hidden"
          >
            <Menu className="h-4 w-4" />
          </Button>
        ) : null}
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold leading-7 text-zinc-900">{activeRoute.title}</h1>
            {navigationStatus ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-400 bg-zinc-100 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-800">
                <Loader2 className="h-3 w-3 animate-spin" />
                {navigationStatus}
              </span>
            ) : null}
          </div>
          <p className="text-xs text-zinc-500">{pathname} • Beyond AI University Staff CMS</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 items-center gap-1.5 rounded-md border border-zinc-600 bg-white px-4 text-sm font-semibold text-zinc-900 transition-colors hover:bg-zinc-100"
        >
          View Public Site
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </header>
  );
}
