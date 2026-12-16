'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import type { StaffSessionUser } from '@/server/auth/guard';
import { AdminPageSkeleton } from './admin-page-skeleton';
import { CmsSidebar } from './cms-sidebar';
import { CmsTopbar } from './cms-topbar';

export interface CmsShellProps {
  user: StaffSessionUser;
  children: React.ReactNode;
}

const IS_DEV = process.env.NODE_ENV === 'development';

export function CmsShell({ user, children }: CmsShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [pendingHref, setPendingHref] = React.useState<string | null>(null);
  const [isCompilingTab, setIsCompilingTab] = React.useState(false);
  const visitedPathsRef = React.useRef<Set<string>>(new Set([pathname]));

  // Record visited routes and clear optimistic loading skeleton once navigation finishes
  React.useEffect(() => {
    visitedPathsRef.current.add(pathname);
    setPendingHref(null);
    setIsCompilingTab(false);
  }, [pathname]);

  // Safety timeout so an aborted navigation never stays on the skeleton
  React.useEffect(() => {
    if (!pendingHref) return;
    const timer = window.setTimeout(() => {
      setPendingHref(null);
      setIsCompilingTab(false);
    }, 15000);
    return () => window.clearTimeout(timer);
  }, [pendingHref]);

  const handleStartNavigation = React.useCallback(
    (href: string) => {
      if (href !== pathname) {
        setPendingHref(href);
        setIsCompilingTab(IS_DEV && !visitedPathsRef.current.has(href));
      }
      setMobileOpen(false);
    },
    [pathname],
  );

  const isSwitchingRoute = Boolean(pendingHref && pendingHref !== pathname);
  const statusLabel = isSwitchingRoute
    ? isCompilingTab
      ? 'Compiling tab...'
      : 'Loading tab...'
    : null;

  return (
    <div className="flex min-h-screen bg-[#F4F6FA] text-[#040A38]">
      {/* Desktop Sidebar */}
      <div className="hidden lg:sticky lg:top-0 lg:block lg:h-screen">
        <CmsSidebar
          user={user}
          pendingHref={pendingHref}
          onNavigate={handleStartNavigation}
        />
      </div>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="CMS Navigation"
          className="fixed inset-0 z-50 flex bg-[#040A38]/55 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <div className="h-full" onClick={(e) => e.stopPropagation()}>
            <CmsSidebar
              user={user}
              pendingHref={pendingHref}
              onNavigate={handleStartNavigation}
              onCloseMobile={() => setMobileOpen(false)}
            />
          </div>
        </div>
      ) : null}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <CmsTopbar
          activePathnameOverride={pendingHref}
          navigationStatus={statusLabel}
          onOpenMobileMenu={() => setMobileOpen(true)}
        />
        <main className="flex-1 px-5 pb-10 pt-7 lg:px-8">
          {isSwitchingRoute ? (
            <AdminPageSkeleton
              route={pendingHref ?? pathname}
              statusLabel={statusLabel ?? 'Loading tab...'}
            />
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
