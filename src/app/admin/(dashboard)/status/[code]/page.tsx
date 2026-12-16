import { notFound } from 'next/navigation';
import {
  ErrorStateView,
  type ErrorStateVariant,
} from '@/components/shared/error-state-view';

const VALID_STATUS_CODES: ReadonlySet<ErrorStateVariant> = new Set([
  '403',
  '404',
  '429',
  '500',
  '504',
  'offline',
]);

interface AdminStatusPageProps {
  params: Promise<{ code: string }>;
}

export default async function AdminStatusPreviewPage({ params }: AdminStatusPageProps) {
  const { code } = await params;
  const normalized = code.trim().toLowerCase() as ErrorStateVariant;

  if (!VALID_STATUS_CODES.has(normalized)) {
    notFound();
  }

  return <ErrorStateView variant={normalized} embedded />;
}
