'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import {
  PublicDetailSkeleton,
  type PublicDetailSkeletonVariant,
} from './public-detail-skeleton';

export interface PublicDetailTransitionProviderProps {
  children: React.ReactNode;
}

interface PendingDetailNavigation {
  variant: PublicDetailSkeletonVariant;
  targetPathname: string;
  isCompiling: boolean;
  schoolName: string;
}

const IS_DEV = process.env.NODE_ENV === 'development';

function resolveDetailVariant(pathname: string): PublicDetailSkeletonVariant | null {
  if (/^\/programs\/[^/]+/.test(pathname)) return 'program';
  if (/^\/news\/[^/]+/.test(pathname)) return 'news';
  if (pathname === '/admin' || pathname === '/admin/login') return 'admin';
  return null;
}

function readCurrentSchoolName(): string {
  if (typeof document === 'undefined') return 'Beyond AI University';
  const brandLink = document.querySelector('header a[href="/"]');
  const text = brandLink?.textContent?.replace(/^BA\s*/i, '').trim();
  return text || 'Beyond AI University';
}

export function PublicDetailTransitionProvider({
  children,
}: PublicDetailTransitionProviderProps) {
  const pathname = usePathname();
  const [pending, setPending] = React.useState<PendingDetailNavigation | null>(null);
  const compiledFamiliesRef = React.useRef<Set<PublicDetailSkeletonVariant>>(new Set());

  // Record visited detail route families and clear optimistic overlay once the route commits
  React.useEffect(() => {
    const currentVariant = resolveDetailVariant(pathname);
    if (currentVariant) {
      compiledFamiliesRef.current.add(currentVariant);
    } else if (pathname.startsWith('/admin')) {
      compiledFamiliesRef.current.add('admin');
    }
    setPending(null);
  }, [pathname]);

  // Safety timeout so an aborted or failed navigation never leaves the skeleton open
  React.useEffect(() => {
    if (!pending) return;
    const timer = window.setTimeout(() => {
      setPending(null);
    }, 15000);
    return () => window.clearTimeout(timer);
  }, [pending]);

  const handleClickCapture = React.useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      // Never intercept inside the Staff CMS (which has its own route skeletons)
      if (pathname.startsWith('/admin')) return;
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target as HTMLElement | null;
      const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== '_self') return;
      if (anchor.hasAttribute('download')) return;

      let parsedUrl: URL;
      try {
        parsedUrl = new URL(anchor.href, window.location.origin);
      } catch {
        return;
      }

      if (parsedUrl.origin !== window.location.origin) return;
      if (parsedUrl.pathname === pathname) return;

      const variant = resolveDetailVariant(parsedUrl.pathname);
      if (!variant) return;

      const isCompiling = IS_DEV && !compiledFamiliesRef.current.has(variant);
      setPending({
        variant,
        targetPathname: parsedUrl.pathname,
        isCompiling,
        schoolName: readCurrentSchoolName(),
      });
    },
    [pathname],
  );

  return (
    <div onClickCapture={handleClickCapture}>
      {children}
      {pending ? (
        <div className="fixed inset-0 z-[100] overflow-y-auto bg-white">
          <PublicDetailSkeleton
            variant={pending.variant}
            schoolName={pending.schoolName}
            statusLabel={
              pending.variant === 'admin'
                ? pending.isCompiling
                  ? 'Compiling Staff CMS...'
                  : 'Opening Staff CMS...'
                : pending.isCompiling
                  ? 'Compiling page...'
                  : 'Loading page...'
            }
          />
        </div>
      ) : null}
    </div>
  );
}
