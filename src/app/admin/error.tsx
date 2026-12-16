'use client';

import * as React from 'react';
import {
  classifyRuntimeError,
  ErrorStateView,
} from '@/components/shared/error-state-view';

interface AdminRootErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function AdminRootErrorPage({ error, reset }: AdminRootErrorPageProps) {
  const variant = classifyRuntimeError(error);

  return (
    <ErrorStateView
      variant={variant}
      referenceId={error?.digest ?? null}
      onRetry={() => reset()}
    />
  );
}
