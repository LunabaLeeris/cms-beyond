'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, RotateCw } from 'lucide-react';
import { PublicHeader } from '@/modules/public/components/public-header';
import { cn } from '@/lib/utils';

export type ErrorStateVariant = '404' | '504' | '500' | '403' | '429' | 'offline';

export interface ErrorStateViewProps {
  variant: ErrorStateVariant;
  /** Optional custom title override */
  title?: string;
  /** Optional custom description override */
  description?: string;
  /** Optional safe diagnostic reference ID (e.g., Next.js error digest) */
  referenceId?: string | null;
  /** Optional safe footer note override */
  footerNote?: string;
  /** Optional retry handler (e.g., Next.js error boundary reset or health check) */
  onRetry?: () => void | Promise<void>;
  /** Initial retry countdown in seconds for 429 rate-limited state */
  retryAfterSeconds?: number;
  /** School name shown in the top PublicHeader when not embedded */
  schoolName?: string;
  /** Hide the outer PublicHeader + full-viewport min-height when rendered inside CmsShell */
  embedded?: boolean;
  /** Optional className for outer wrapper */
  className?: string;
}

interface VariantPreset {
  statusPill: string;
  code: string;
  leftCaption: string;
  badgeText: string;
  badgeTone: 'neutral' | 'amber' | 'danger';
  title: string;
  description: string;
  primaryCtaTone: 'green' | 'navy';
  footerNote: string;
}

const VARIANT_PRESETS: Record<ErrorStateVariant, VariantPreset> = {
  '404': {
    statusPill: 'STATUS 404',
    code: '404',
    leftCaption: 'PUBLIC & CMS ROUTE FALLBACK',
    badgeText: 'ERROR 404 · PAGE NOT FOUND',
    badgeTone: 'neutral',
    title: 'This page drifted out of orbit.',
    description:
      "The program, campus update, or page you're looking for may have moved, been unpublished, or never existed.",
    primaryCtaTone: 'green',
    footerNote: 'Think this link is broken? Email admissions@beyondai.edu',
  },
  '504': {
    statusPill: 'STATUS 504',
    code: '504',
    leftCaption: 'NETWORK & GATEWAY TIMEOUT',
    badgeText: 'ERROR 504 · CONNECTION TIMED OUT',
    badgeTone: 'amber',
    title: 'Signal took too long to return.',
    description:
      'Our campus servers did not respond in time. Any unsaved work in your browser is safe—try refreshing in a moment.',
    primaryCtaTone: 'green',
    footerNote: 'Status: Gateway Timeout · Usually clears within a few seconds',
  },
  '500': {
    statusPill: 'STATUS 500',
    code: '500',
    leftCaption: 'APP ERROR BOUNDARY',
    badgeText: 'ERROR 500 · INTERNAL ERROR',
    badgeTone: 'danger',
    title: 'Something went wrong on our end.',
    description:
      'An unexpected error interrupted this page. Our team has been notified automatically and no personal data was exposed.',
    primaryCtaTone: 'green',
    footerNote: 'Logged safely on server · Try reloading to recover',
  },
  '403': {
    statusPill: 'STATUS 403',
    code: '403',
    leftCaption: 'STAFF CMS RBAC GUARD',
    badgeText: 'ERROR 403 · ADMIN ACCESS REQUIRED',
    badgeTone: 'amber',
    title: "You don't have access to this area.",
    description:
      'This Staff CMS route is restricted to Administrator accounts. Return to your workspace or sign in with an Admin account.',
    primaryCtaTone: 'navy',
    footerNote: 'Role-Based Access Control · Attempt recorded in Audit Log',
  },
  '429': {
    statusPill: 'STATUS 429',
    code: '429',
    leftCaption: 'ABUSE & RATE-LIMIT PROTECTION',
    badgeText: 'ERROR 429 · TOO MANY REQUESTS',
    badgeTone: 'amber',
    title: 'Slow down for a moment.',
    description:
      'Too many requests arrived in a short window. To protect campus forms and accounts, please wait briefly before trying again.',
    primaryCtaTone: 'navy',
    footerNote: 'Retry-After window active · Automated rate-limit protection',
  },
  offline: {
    statusPill: 'OFFLINE',
    code: 'OFF',
    leftCaption: 'CLIENT CONNECTIVITY STATE',
    badgeText: 'OFFLINE · NO INTERNET CONNECTION',
    badgeTone: 'neutral',
    title: "You're currently offline.",
    description:
      "We couldn't reach Beyond AI University. Check your Wi-Fi or network cable—this page will reconnect once you're back online.",
    primaryCtaTone: 'green',
    footerNote: 'Waiting for network signal · Local drafts stay intact',
  },
};

const BADGE_TONE_CLASSES: Record<VariantPreset['badgeTone'], string> = {
  neutral: 'border-[#E2E8F0] bg-[#F4F6FA] text-[#4B5563]',
  amber: 'border-[#FDE68A] bg-[#FEF3C7] text-[#92400E]',
  danger: 'border-[#FECACA] bg-[#FEE2E2] text-[#991B1B]',
};

/**
 * Safely maps an unknown runtime Error into one of our error screen variants
 * without ever echoing raw stack traces or internal server messages into the UI.
 */
export function classifyRuntimeError(
  error?: (Error & { digest?: string; status?: number }) | null,
): '504' | '429' | '403' | '500' {
  if (!error) return '500';
  if (error.status === 504) return '504';
  if (error.status === 429) return '429';
  if (error.status === 403) return '403';

  const name = (error.name ?? '').toLowerCase();
  const message = (error.message ?? '').toLowerCase();

  if (
    name.includes('timeout') ||
    name.includes('abort') ||
    message.includes('timed out') ||
    message.includes('etimedout') ||
    message.includes('gateway timeout') ||
    message.includes('504')
  ) {
    return '504';
  }
  if (message.includes('too many requests') || message.includes('rate limit') || message.includes('429')) {
    return '429';
  }
  if (message.includes('forbidden') || message.includes('admin access') || message.includes('403')) {
    return '403';
  }
  return '500';
}

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function ErrorEmblem({ variant }: { variant: ErrorStateVariant }) {
  switch (variant) {
    case '404':
      return (
        <svg
          width="112"
          height="112"
          viewBox="0 0 112 112"
          fill="none"
          aria-hidden="true"
          className="h-28 w-28"
        >
          <circle
            cx="56"
            cy="56"
            r="46"
            stroke="#3B4A8B"
            strokeWidth="1.5"
            strokeDasharray="4 5"
          />
          <circle cx="56" cy="56" r="32" stroke="#1E2B6B" strokeWidth="1.25" />
          {/* Diagonal rocket mark */}
          <path
            d="M71.5 40.5C63.5 41.2 55.6 45 49.4 51.2L44.2 56.4L55.6 67.8L60.8 62.6C67 56.4 70.8 48.5 71.5 40.5Z"
            fill="#FFFFFF"
          />
          <path d="M46.4 54.2L37.5 55.4L44.2 62.1L46.4 54.2Z" fill="#93C5FD" />
          <path d="M57.8 65.6L56.6 74.5L49.9 67.8L57.8 65.6Z" fill="#93C5FD" />
          <circle cx="59.2" cy="52.8" r="3.4" fill="#040A38" />
          <path d="M41.5 64.5L36.5 73.5L45.5 68.5L41.5 64.5Z" fill="#FBBF24" />
          {/* Orbit stars */}
          <path
            d="M84 28L85.8 32.2L90 34L85.8 35.8L84 40L82.2 35.8L78 34L82.2 32.2L84 28Z"
            fill="#FBBF24"
          />
          <circle cx="24" cy="40" r="2.2" fill="#38BDF8" />
          <circle cx="86" cy="78" r="2" fill="#FFFFFF" fillOpacity="0.8" />
        </svg>
      );

    case '504':
      return (
        <svg
          width="112"
          height="112"
          viewBox="0 0 112 112"
          fill="none"
          aria-hidden="true"
          className="h-28 w-28"
        >
          <circle cx="56" cy="56" r="42" stroke="#1E2B6B" strokeWidth="2" />
          <path
            d="M56 14A42 42 0 0 1 95.4 70.5"
            stroke="#38BDF8"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <circle cx="56" cy="56" r="27" stroke="#FFFFFF" strokeWidth="2.5" />
          <path
            d="M56 39V56L67 63"
            stroke="#FFFFFF"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="56" cy="56" r="3" fill="#FFFFFF" />
          <circle cx="25" cy="30" r="2.2" fill="#FBBF24" />
          <circle cx="90" cy="84" r="2" fill="#FFFFFF" fillOpacity="0.7" />
        </svg>
      );

    case '500':
      return (
        <svg
          width="112"
          height="112"
          viewBox="0 0 112 112"
          fill="none"
          aria-hidden="true"
          className="h-28 w-28"
        >
          <circle cx="56" cy="56" r="42" stroke="#1E2B6B" strokeWidth="1.5" strokeDasharray="3 5" />
          <rect
            x="33"
            y="33"
            width="46"
            height="46"
            rx="12"
            fill="#0B1554"
            stroke="#FFFFFF"
            strokeWidth="2.5"
          />
          {/* Chip pins */}
          <path
            d="M46 25V33M56 25V33M66 25V33M46 79V87M56 79V87M66 79V87M25 46H33M25 56H33M25 66H33M79 46H87M79 56H87M79 66H87"
            stroke="#64748B"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          {/* Exclamation alert inside chip */}
          <path d="M56 44V58" stroke="#F87171" strokeWidth="3.8" strokeLinecap="round" />
          <circle cx="56" cy="67" r="2.5" fill="#F87171" />
          <circle cx="88" cy="28" r="2.5" fill="#F87171" />
          <circle cx="24" cy="82" r="2" fill="#38BDF8" />
        </svg>
      );

    case '403':
      return (
        <svg
          width="112"
          height="112"
          viewBox="0 0 112 112"
          fill="none"
          aria-hidden="true"
          className="h-28 w-28"
        >
          <circle cx="56" cy="56" r="44" stroke="#1E2B6B" strokeWidth="1.5" />
          <path
            d="M41 51V42C41 33.7 47.7 27 56 27C64.3 27 71 33.7 71 42V51"
            stroke="#FFFFFF"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <rect x="33" y="50" width="46" height="34" rx="10" fill="#FFFFFF" />
          <circle cx="56" cy="64" r="3.8" fill="#040A38" />
          <path d="M56 67V74" stroke="#040A38" strokeWidth="3" strokeLinecap="round" />
          <circle cx="86" cy="30" r="2.5" fill="#FBBF24" />
          <circle cx="24" cy="76" r="2" fill="#38BDF8" />
        </svg>
      );

    case '429':
      return (
        <svg
          width="112"
          height="112"
          viewBox="0 0 112 112"
          fill="none"
          aria-hidden="true"
          className="h-28 w-28"
        >
          <circle cx="56" cy="56" r="40" stroke="#1E2B6B" strokeWidth="5" />
          <path
            d="M56 16A40 40 0 0 1 84.3 84.3"
            stroke="#FBBF24"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <rect x="44" y="42" width="8.5" height="28" rx="4.25" fill="#FFFFFF" />
          <rect x="59.5" y="42" width="8.5" height="28" rx="4.25" fill="#FFFFFF" />
          <circle cx="28" cy="84" r="3" fill="#38BDF8" />
          <circle cx="88" cy="24" r="2" fill="#FFFFFF" fillOpacity="0.8" />
        </svg>
      );

    case 'offline':
      return (
        <svg
          width="112"
          height="112"
          viewBox="0 0 112 112"
          fill="none"
          aria-hidden="true"
          className="h-28 w-28"
        >
          <circle cx="56" cy="56" r="42" stroke="#1E2B6B" strokeWidth="1.5" strokeDasharray="3 5" />
          <path
            d="M28 48C35.8 40.8 45.4 37 56 37C66.6 37 76.2 40.8 84 48"
            stroke="#94A3B8"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M38 59C43 54.4 49.2 52 56 52C62.8 52 69 54.4 74 59"
            stroke="#CBD5E1"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <circle cx="56" cy="72" r="4.2" fill="#FFFFFF" />
          {/* Coral slash */}
          <path d="M31 81L81 31" stroke="#F87171" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="24" cy="34" r="2" fill="#38BDF8" />
          <circle cx="88" cy="78" r="2" fill="#FBBF24" />
        </svg>
      );
  }
}

export function ErrorStateView({
  variant,
  title,
  description,
  referenceId,
  footerNote,
  onRetry,
  retryAfterSeconds = 165,
  schoolName = 'Beyond AI University',
  embedded = false,
  className,
}: ErrorStateViewProps) {
  const router = useRouter();
  const preset = VARIANT_PRESETS[variant];
  const [retrying, setRetrying] = React.useState(false);
  const [remainingSeconds, setRemainingSeconds] = React.useState(
    variant === '429' ? Math.max(0, retryAfterSeconds) : 0,
  );

  React.useEffect(() => {
    if (variant !== '429' || remainingSeconds <= 0) return;
    const interval = window.setInterval(() => {
      setRemainingSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [variant, remainingSeconds]);

  async function handleRetryClick() {
    if (retrying) return;
    setRetrying(true);
    try {
      if (onRetry) {
        await onRetry();
      } else {
        window.location.reload();
      }
    } finally {
      setRetrying(false);
    }
  }

  function handleGoBack() {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
    } else {
      router.push('/');
    }
  }

  const resolvedTitle = title ?? preset.title;
  const resolvedDescription = description ?? preset.description;
  const resolvedFooter =
    footerNote ??
    (variant === '500' && referenceId
      ? `Reference ID: ${referenceId} · Logged safely on server`
      : preset.footerNote);

  const primaryButtonClass =
    preset.primaryCtaTone === 'green'
      ? 'inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#2ED45A] px-6 text-sm font-bold text-[#040A38] transition-colors hover:bg-[#25BA4D] disabled:cursor-not-allowed disabled:opacity-60'
      : 'inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#040A38] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#0B1554] disabled:cursor-not-allowed disabled:opacity-60';

  const secondaryButtonClass =
    'inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#CBD5E1] bg-white px-6 text-sm font-semibold text-[#040A38] transition-colors hover:border-[#040A38] hover:bg-[#F4F6FA] disabled:cursor-not-allowed disabled:opacity-60';

  const card = (
    <section
      aria-labelledby="error-state-heading"
      className={cn(
        'w-full max-w-[920px] overflow-hidden rounded-[24px] border border-[#E2E8F0] bg-white shadow-[0_24px_56px_-12px_rgba(4,10,56,0.12)] md:grid md:min-h-[480px] md:grid-cols-[386px_1fr]',
        className,
      )}
    >
      {/* Left Cosmic Space Navy Panel */}
      <div className="relative flex flex-col items-center justify-between overflow-hidden bg-[#040A38] px-8 py-9 text-center text-white">
        {/* Subtle atmospheric radial glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-[#1E3A8A]/25 blur-3xl"
        />

        <span className="relative z-10 inline-flex items-center rounded-full border border-white/15 bg-white/5 px-3.5 py-1 font-mono text-[11px] font-medium tracking-[0.14em] text-white/90">
          {preset.statusPill}
        </span>

        <div className="relative z-10 my-8 flex flex-col items-center gap-5 md:my-0">
          <ErrorEmblem variant={variant} />
          <p className="font-mono text-5xl font-bold tracking-[-0.04em] text-white sm:text-[54px]">
            {preset.code}
          </p>
        </div>

        <p className="relative z-10 font-mono text-[10px] font-medium tracking-[0.16em] text-white/55">
          {preset.leftCaption}
        </p>
      </div>

      {/* Right White Content Panel */}
      <div className="flex flex-col justify-center px-7 py-9 sm:px-12 sm:py-12">
        <div className="flex flex-col items-start">
          <span
            className={cn(
              'inline-flex items-center rounded-full border px-3 py-1 font-mono text-[10px] font-bold tracking-[0.1em]',
              BADGE_TONE_CLASSES[preset.badgeTone],
            )}
          >
            {preset.badgeText}
          </span>

          <h1
            id="error-state-heading"
            className="mt-5 text-[28px] font-bold leading-[1.2] tracking-[-0.03em] text-[#040A38] sm:text-[32px]"
          >
            {resolvedTitle}
          </h1>

          <p className="mt-3 text-[15px] leading-relaxed text-[#4B5563]">
            {resolvedDescription}
          </p>

          {/* Action Buttons */}
          <div className="mt-7 flex flex-wrap items-center gap-3">
            {variant === '404' ? (
              embedded ? (
                <>
                  <Link href="/admin" className={primaryButtonClass}>
                    Go to CMS Overview
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link href="/" className={secondaryButtonClass}>
                    View Public Site
                  </Link>
                </>
              ) : (
                <>
                  <Link href="/" className={primaryButtonClass}>
                    Back to Home
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link href="/#programs" className={secondaryButtonClass}>
                    Explore Programs
                  </Link>
                </>
              )
            ) : null}

            {variant === '504' ? (
              <>
                <button
                  type="button"
                  onClick={handleRetryClick}
                  disabled={retrying}
                  className={primaryButtonClass}
                >
                  {retrying ? 'Retrying...' : 'Try Again'}
                  <RotateCw className={cn('h-4 w-4', retrying && 'animate-spin')} />
                </button>
                <Link href={embedded ? '/admin' : '/'} className={secondaryButtonClass}>
                  {embedded ? 'Go to CMS Overview' : 'Back to Home'}
                </Link>
              </>
            ) : null}

            {variant === '500' ? (
              <>
                <button
                  type="button"
                  onClick={handleRetryClick}
                  disabled={retrying}
                  className={primaryButtonClass}
                >
                  {retrying ? 'Reloading...' : 'Reload Page'}
                  <RotateCw className={cn('h-4 w-4', retrying && 'animate-spin')} />
                </button>
                <Link href={embedded ? '/admin' : '/'} className={secondaryButtonClass}>
                  {embedded ? 'Go to CMS Overview' : 'Return to Home'}
                </Link>
              </>
            ) : null}

            {variant === '403' ? (
              <>
                <Link href="/admin" className={primaryButtonClass}>
                  Go to CMS Overview
                  <ArrowRight className="h-4 w-4 text-white" />
                </Link>
                <Link href="/admin/login" className={secondaryButtonClass}>
                  Switch Staff Account
                </Link>
              </>
            ) : null}

            {variant === '429' ? (
              <>
                <Link href={embedded ? '/admin' : '/'} className={primaryButtonClass}>
                  {embedded ? 'Go to CMS Overview' : 'Back to Home'}
                  <ArrowRight className="h-4 w-4 text-white" />
                </Link>
                <button
                  type="button"
                  onClick={handleRetryClick}
                  disabled={remainingSeconds > 0 || retrying}
                  className={secondaryButtonClass}
                >
                  {remainingSeconds > 0
                    ? `Retry in ${formatCountdown(remainingSeconds)}`
                    : retrying
                      ? 'Retrying...'
                      : 'Try Again Now'}
                </button>
              </>
            ) : null}

            {variant === 'offline' ? (
              <>
                <button
                  type="button"
                  onClick={handleRetryClick}
                  disabled={retrying}
                  className={primaryButtonClass}
                >
                  {retrying ? 'Checking...' : 'Check Connection'}
                  <RotateCw className={cn('h-4 w-4', retrying && 'animate-spin')} />
                </button>
                <button type="button" onClick={handleGoBack} className={secondaryButtonClass}>
                  Go Back
                </button>
              </>
            ) : null}
          </div>

          {/* Monospace Footer Meta */}
          <div className="mt-8 w-full border-t border-[#E2E8F0] pt-4">
            <p className="font-mono text-xs text-[#64748B]">{resolvedFooter}</p>
          </div>
        </div>
      </div>
    </section>
  );

  if (embedded) {
    return (
      <div className="flex w-full items-center justify-center py-6">
        {card}
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F6FA]">
      <PublicHeader schoolName={schoolName} />
      <main className="flex flex-1 items-center justify-center px-5 py-12 sm:px-8">
        {card}
      </main>
    </div>
  );
}
