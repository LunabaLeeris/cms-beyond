'use client';

import * as React from 'react';

export interface AnalyticsTrackerProps {
  path: string;
  contentType: 'LANDING' | 'PROGRAM' | 'NEWS';
  contentSlug?: string | null;
}

type DeviceTypeValue = 'DESKTOP' | 'MOBILE' | 'TABLET';

const ENDPOINT = '/api/v1/public/analytics';
const MAX_DWELL_SECONDS = 1800;

function detectCoarseDeviceType(): DeviceTypeValue {
  if (typeof window === 'undefined') return 'DESKTOP';
  const width = window.innerWidth;
  if (width < 768) return 'MOBILE';
  if (width < 1024) return 'TABLET';
  return 'DESKTOP';
}

function sendAnalyticsPayload(payload: Record<string, unknown>, preferBeacon = false): void {
  const serialized = JSON.stringify(payload);

  if (preferBeacon && typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
    try {
      const blob = new Blob([serialized], { type: 'application/json' });
      const sent = navigator.sendBeacon(ENDPOINT, blob);
      if (sent) return;
    } catch {
      // Fall back to keepalive fetch below
    }
  }

  if (typeof fetch === 'function') {
    void fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: serialized,
      keepalive: true,
      credentials: 'omit',
    }).catch(() => undefined);
  }
}

/**
 * Privacy-first client tracker for public pages.
 * - Zero cookies, zero localStorage, zero fingerprinting, zero PII.
 * - Tracks PAGE_VIEW on mount, delegated CONTENT_CLICK on marked links,
 *   and active-tab TIME_ON_PAGE dwell time capped at 1800 seconds.
 */
export function AnalyticsTracker({
  path,
  contentType,
  contentSlug = null,
}: AnalyticsTrackerProps) {
  const sentViewKeyRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    const deviceType = detectCoarseDeviceType();
    const viewKey = `${path}:${contentType}:${contentSlug ?? ''}`;

    if (sentViewKeyRef.current !== viewKey) {
      sentViewKeyRef.current = viewKey;
      sendAnalyticsPayload({
        eventType: 'PAGE_VIEW',
        path,
        contentType,
        ...(contentSlug ? { contentSlug } : {}),
        deviceType,
      });
    }

    let visibleStartedAt: number | null =
      typeof document !== 'undefined' && document.visibilityState === 'visible'
        ? Date.now()
        : null;
    let accumulatedMs = 0;

    function flushDwellTime() {
      if (visibleStartedAt !== null) {
        accumulatedMs += Math.max(0, Date.now() - visibleStartedAt);
        visibleStartedAt = null;
      }
      const durationSec = Math.min(MAX_DWELL_SECONDS, Math.round(accumulatedMs / 1000));
      accumulatedMs = 0;

      if (durationSec >= 1) {
        sendAnalyticsPayload(
          {
            eventType: 'TIME_ON_PAGE',
            path,
            contentType,
            ...(contentSlug ? { contentSlug } : {}),
            durationSec,
            deviceType,
          },
          true,
        );
      }
    }

    function handleVisibilityChange() {
      if (document.visibilityState === 'hidden') {
        flushDwellTime();
      } else if (document.visibilityState === 'visible') {
        visibleStartedAt = Date.now();
      }
    }

    function handlePageHide() {
      flushDwellTime();
    }

    function handleDelegatedClick(event: MouseEvent) {
      const target = event.target as HTMLElement | null;
      const trackable = target?.closest<HTMLElement>('[data-analytics-click]');
      if (!trackable) return;

      const clickType = trackable.dataset.analyticsType as
        | 'LANDING'
        | 'PROGRAM'
        | 'NEWS'
        | undefined;
      const clickSlug = trackable.dataset.analyticsSlug?.trim() || null;
      const clickPath = trackable.dataset.analyticsPath?.trim() || path;

      sendAnalyticsPayload(
        {
          eventType: 'CONTENT_CLICK',
          path: clickPath.startsWith('/') ? clickPath : path,
          contentType:
            clickType === 'PROGRAM' || clickType === 'NEWS' || clickType === 'LANDING'
              ? clickType
              : contentType,
          ...(clickSlug ? { contentSlug: clickSlug } : {}),
          deviceType,
        },
        true,
      );
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('click', handleDelegatedClick, { passive: true });
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('click', handleDelegatedClick);
      window.removeEventListener('pagehide', handlePageHide);
      flushDwellTime();
    };
  }, [path, contentType, contentSlug]);

  return null;
}
