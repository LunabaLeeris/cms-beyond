'use client';

import * as React from 'react';
import { ErrorStateView } from '@/components/shared/error-state-view';

/**
 * Listens for browser offline/online connectivity transitions and renders the
 * full Space & Signal Offline recovery screen without destroying in-memory form drafts.
 */
export function NetworkOfflineOverlay() {
  const [isOffline, setIsOffline] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === 'undefined') return;

    const syncStatus = () => {
      setIsOffline(navigator.onLine === false);
    };

    syncStatus();
    window.addEventListener('offline', syncStatus);
    window.addEventListener('online', syncStatus);

    return () => {
      window.removeEventListener('offline', syncStatus);
      window.removeEventListener('online', syncStatus);
    };
  }, []);

  async function handleCheckConnection() {
    try {
      const response = await fetch('/api/v1/health', {
        method: 'GET',
        cache: 'no-store',
      });
      if (response.ok) {
        setIsOffline(false);
        return;
      }
    } catch {
      // Remain in offline view until connectivity is restored
    }

    if (typeof navigator !== 'undefined' && navigator.onLine) {
      setIsOffline(false);
    }
  }

  if (!isOffline) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-label="Offline connection notice"
      className="fixed inset-0 z-[100] overflow-y-auto bg-[#F4F6FA]"
    >
      <ErrorStateView variant="offline" onRetry={handleCheckConnection} />
    </div>
  );
}
