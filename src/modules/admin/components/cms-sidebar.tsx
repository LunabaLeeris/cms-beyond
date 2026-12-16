'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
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
import { HeroBackgroundCanvas } from '@/components/shared/hero-background-canvas';
import { cn } from '@/lib/utils';
import type { StaffSessionUser } from '@/server/auth/guard';

export interface CmsSidebarProps {
  user: StaffSessionUser;
  pendingHref?: string | null;
  onNavigate?: (href: string) => void;
  onCloseMobile?: () => void;
}

const WORKSPACE_NAV = [
  { href: '/admin', label: 'Overview & Analytics', icon: LayoutDashboard, exact: true },
  { href: '/admin/sections', label: 'Landing Sections', icon: Layers },
  { href: '/admin/programs', label: 'Programs', icon: BookOpen },
  { href: '/admin/news', label: 'News & Events', icon: FileText },
  { href: '/admin/media', label: 'Media Library', icon: FolderOpen },
];

const ADMIN_ONLY_NAV = [
  { href: '/admin/settings', label: 'Site, Hero & FAQ', icon: Settings },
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
    if (exact) return effectivePath === href || effectivePath === '/admin/analytics';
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
    <aside className="relative flex h-full w-[260px] shrink-0 flex-col justify-between overflow-hidden bg-[#040A38] px-4 py-5 text-white">
      {/* Calm subtle galaxy backdrop with sparse pinprick stars (no bright flares) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-70"
        style={{ backgroundImage: 'url(/images/metrics-stars-bg.jpg)' }}
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[#040A38]/55" />
      <HeroBackgroundCanvas
        effect="STARFIELD"
        density={12}
        speed={16}
        opacity={48}
        tone="LIGHT"
        includeFlares={false}
        maxParticles={18}
      />

      <div className="relative z-10 flex flex-col gap-6">
        {/* Brand Row */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4 pl-1.5">
          <Link
            href="/admin"
            onClick={() => onNavigate?.('/admin')}
            className="flex items-center gap-2.5"
          >
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2ED45A] font-mono text-[11px] font-bold text-[#040A38]"
            >
              BA
            </span>
            <div className="flex flex-col">
              <span className="text-[15px] font-bold leading-tight tracking-tight text-white">
                Beyond AI
              </span>
              <span className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[#2ED45A]">
                Staff CMS
              </span>
            </div>
          </Link>

          {onCloseMobile ? (
            <button
              type="button"
              aria-label="Close sidebar"
              onClick={onCloseMobile}
              className="rounded-lg p-1.5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        {/* Workspace Navigation */}
        <nav aria-label="CMS Content Navigation" className="flex flex-col gap-1">
          <span className="px-3 pb-1 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
            WORKSPACE
          </span>
          {WORKSPACE_NAV.map((item) => {
            const Icon = item.icon;
            const active = isActiveLink(item.href, item.exact);
            const isPending = pendingHref === item.href && pathname !== item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => onNavigate?.(item.href)}
                className={cn(
                  'flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-[13px] transition-colors',
                  active
                    ? 'border border-white/20 bg-[#0B1554] font-bold text-white'
                    : 'border border-transparent font-medium text-slate-300 hover:bg-white/5 hover:text-white',
                )}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={cn(
                      'h-4 w-4 shrink-0',
                      active ? 'text-white' : 'text-slate-400',
                    )}
                  />
                  <span>{item.label}</span>
                </span>
                {isPending ? (
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-white" />
                ) : null}
              </Link>
            );
          })}
        </nav>

        {/* Admin-Only RBAC Navigation */}
        {isAdmin ? (
          <nav aria-label="Administrator Navigation" className="flex flex-col gap-1">
            <span className="px-3 pb-1 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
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
                    'flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-[13px] transition-colors',
                    active
                      ? 'border border-white/20 bg-[#0B1554] font-bold text-white'
                      : 'border border-transparent font-medium text-slate-300 hover:bg-white/5 hover:text-white',
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={cn(
                        'h-4 w-4 shrink-0',
                        active ? 'text-white' : 'text-slate-400',
                      )}
                    />
                    <span>{item.label}</span>
                  </span>
                  {isPending ? (
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-white" />
                  ) : null}
                </Link>
              );
            })}
          </nav>
        ) : null}
      </div>

      {/* Staff Profile & Sign Out Card */}
      <div className="relative z-10 flex flex-col gap-3 rounded-2xl border border-white/15 bg-[#0B1554]/80 p-3.5 backdrop-blur-xs">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2ED45A]/20 font-mono text-[11px] font-bold text-[#2ED45A]">
            {getInitials(user.name)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-bold text-white">{user.name}</p>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#2ED45A]">
              {user.role}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 text-xs font-semibold text-slate-200 transition-colors hover:border-white/30 hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          <LogOut className="h-3.5 w-3.5" />
          {signingOut ? 'Signing out...' : 'Sign Out'}
        </button>
      </div>
    </aside>
  );
}
