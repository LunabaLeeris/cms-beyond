'use client';

import * as React from 'react';
import type { StaffSessionUser } from '@/server/auth/guard';
import { CmsSidebar } from './cms-sidebar';
import { CmsTopbar } from './cms-topbar';

export interface CmsShellProps {
  user: StaffSessionUser;
  children: React.ReactNode;
}

export function CmsShell({ user, children }: CmsShellProps) {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <div className="flex min-h-screen bg-white text-zinc-900">
      {/* Desktop Sidebar */}
      <div className="hidden lg:sticky lg:top-0 lg:block lg:h-screen">
        <CmsSidebar user={user} />
      </div>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="CMS Navigation"
          className="fixed inset-0 z-50 flex bg-zinc-900/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <div className="h-full" onClick={(e) => e.stopPropagation()}>
            <CmsSidebar
              user={user}
              onNavigate={() => setMobileOpen(false)}
              onCloseMobile={() => setMobileOpen(false)}
            />
          </div>
        </div>
      ) : null}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <CmsTopbar onOpenMobileMenu={() => setMobileOpen(true)} />
        <main className="flex-1 px-5 pb-10 pt-7 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
