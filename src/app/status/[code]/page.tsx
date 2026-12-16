import type { Metadata } from 'next';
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

const STATUS_TITLES: Record<ErrorStateVariant, string> = {
  '403': '403 Access Denied · Beyond AI University',
  '404': '404 Page Not Found · Beyond AI University',
  '429': '429 Too Many Requests · Beyond AI University',
  '500': '500 Internal Error · Beyond AI University',
  '504': '504 Connection Timed Out · Beyond AI University',
  offline: 'Offline · Beyond AI University',
};

interface StatusPageProps {
  params: Promise<{ code: string }>;
}

function resolveStatusVariant(raw: string): ErrorStateVariant | null {
  const normalized = raw.trim().toLowerCase() as ErrorStateVariant;
  return VALID_STATUS_CODES.has(normalized) ? normalized : null;
}

export async function generateMetadata({ params }: StatusPageProps): Promise<Metadata> {
  const { code } = await params;
  const variant = resolveStatusVariant(code);
  if (!variant) {
    return { title: '404 Page Not Found · Beyond AI University' };
  }
  return {
    title: STATUS_TITLES[variant],
    robots: { index: false, follow: false },
  };
}

export default async function StatusErrorPage({ params }: StatusPageProps) {
  const { code } = await params;
  const variant = resolveStatusVariant(code);

  if (!variant) {
    notFound();
  }

  return <ErrorStateView variant={variant} />;
}
