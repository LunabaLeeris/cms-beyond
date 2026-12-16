'use client';

import * as React from 'react';
import {
  classifyRuntimeError,
  ErrorStateView,
} from '@/components/shared/error-state-view';

interface AdminErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function AdminDashboardErrorPage({ error, reset }: AdminErrorPageProps) {
  const variant = classifyRuntimeError(error);

  return (
    <ErrorStateView
      variant={variant}
      referenceId={error?.digest ?? null}
      onRetry={() => reset()}
      embedded
    />
  );
}
