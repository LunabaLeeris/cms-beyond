'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  BookOpen,
  FileText,
  FolderOpen,
  LayoutDashboard,
  Layers,
  Loader2,
  LogOut,
  Settings,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { StaffSessionUser } from '@/server/auth/guard';

export interface CmsSidebarProps {
  user: StaffSessionUser;
  pendingHref?: string | null;
  onNavigate?: (href: string) => void;
  onCloseMobile?: () => void;
}

const CONTENT_NAV = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/admin/sections', label: 'Landing Sections', icon: Layers },
  { href: '/admin/settings', label: 'Site, Hero & Stats', icon: Settings },
  { href: '/admin/programs', label: 'Programs', icon: BookOpen },
  { href: '/admin/news', label: 'News & Events', icon: FileText },
  { href: '/admin/media', label: 'Media Library', icon: FolderOpen },
];

const ADMIN_ONLY_NAV = [
  { href: '/admin/users', label: 'Staff Users', icon: Users },
  { href: '/admin/audit', label: 'Audit Log', icon: ShieldAlert },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase();
}

export function CmsSidebar({
  user,
  pendingHref = null,
  onNavigate,
  onCloseMobile,
}: CmsSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = React.useState(false);

  const isAdmin = user.role === 'ADMIN';
  const effectivePath = pendingHref ?? pathname;

  function isActiveLink(href: string, exact?: boolean): boolean {
    if (exact) return effectivePath === href;
    return effectivePath === href || effectivePath.startsWith(`${href}/`);
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch('/api/v1/auth/logout', { method: 'POST' });
    } finally {
      router.push('/admin/login');
      router.refresh();
    }
  }

  return (
    <aside className="flex h-full w-[260px] shrink-0 flex-col justify-between border-r border-zinc-300 bg-zinc-100 px-4 py-5">
      <div className="flex flex-col gap-5">
        {/* Brand Row */}
        <div className="flex items-center justify-between pl-1.5">
          <Link
            href="/admin"
            onClick={() => onNavigate?.('/admin')}
            className="flex items-center gap-2.5"
          >
            <span
              aria-hidden="true"
              className="flex h-[26px] w-[26px] items-center justify-center rounded bg-zinc-900 text-[11px] font-bold text-white"
            >
              BA
            </span>
            <span className="text-[15px] font-bold text-zinc-900">Beyond AI</span>
            <Badge variant="outline" className="border-zinc-500 bg-white text-[11px] text-zinc-600">
              CMS
            </Badge>
          </Link>

          {onCloseMobile ? (
            <button
              type="button"
              aria-label="Close sidebar"
              onClick={onCloseMobile}
              className="rounded-md p-1 text-zinc-600 hover:bg-zinc-200 lg:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        {/* Content Navigation */}
        <nav aria-label="CMS Content Navigation" className="flex flex-col gap-1">
          <span className="px-2.5 pb-1 text-[10px] font-bold tracking-wider text-zinc-500">
            CONTENT
          </span>
          {CONTENT_NAV.map((item) => {
            const Icon = item.icon;
            const active = isActiveLink(item.href, item.exact);
            const isPending = pendingHref === item.href && pathname !== item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => onNavigate?.(item.href)}
                className={cn(
                  'flex items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-[13px] transition-colors',
                  active
                    ? 'bg-zinc-900 font-semibold text-white'
                    : 'font-medium text-zinc-900 hover:bg-zinc-200/80',
                )}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {isPending ? <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" /> : null}
              </Link>
            );
          })}
        </nav>

        {/* Admin-Only RBAC Navigation */}
        {isAdmin ? (
          <nav aria-label="Administrator Navigation" className="flex flex-col gap-1">
            <span className="px-2.5 pb-1 text-[10px] font-bold tracking-wider text-zinc-500">
              ADMIN ONLY
            </span>
            {ADMIN_ONLY_NAV.map((item) => {
              const Icon = item.icon;
              const active = isActiveLink(item.href);
              const isPending = pendingHref === item.href && pathname !== item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => onNavigate?.(item.href)}
                  className={cn(
                    'flex items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-[13px] transition-colors',
                    active
                      ? 'bg-zinc-900 font-semibold text-white'
                      : 'font-medium text-zinc-900 hover:bg-zinc-200/80',
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {isPending ? <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" /> : null}
                </Link>
              );
            })}
          </nav>
        ) : null}
      </div>

      {/* Staff Account & Sign Out */}
      <div className="flex flex-col gap-3 border-t border-zinc-300 pt-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full border border-zinc-300 bg-zinc-200 text-xs font-bold text-zinc-900">
            {getInitials(user.name)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold text-zinc-900">{user.name}</p>
            <div className="mt-0.5">
              <Badge
                variant={isAdmin ? 'default' : 'outline'}
                className="px-2 py-0 text-[10px] leading-4"
              >
                {user.role}
              </Badge>
            </div>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          className="w-full border-zinc-500 bg-white font-semibold"
          onClick={handleSignOut}
          disabled={signingOut}
        >
          <LogOut className="h-4 w-4" />
          {signingOut ? 'Signing out...' : 'Sign Out'}
        </Button>
      </div>
    </aside>
  );
}
