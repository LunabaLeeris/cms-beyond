'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowLeft, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { BrandLogoMark } from '@/components/shared/brand-logo-mark';
import { ErrorStateView } from '@/components/shared/error-state-view';
import { HeroBackgroundCanvas } from '@/components/shared/hero-background-canvas';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getSafeNextPath } from '@/lib/safe-next-path';

export { getSafeNextPath };

export interface LoginFormProps {
  nextPath?: string;
  schoolName?: string;
}

function LoginCosmicPanel({ schoolName }: { schoolName: string }) {
  return (
    <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#040A38] p-10 text-white lg:flex xl:p-12">
      {/* Starry galaxy backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: 'url(/images/metrics-stars-bg.jpg)' }}
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[#040A38]/40" />

      {/* Live twinkling starfield canvas (respects prefers-reduced-motion) */}
      <HeroBackgroundCanvas effect="STARFIELD" density={34} speed={24} opacity={60} tone="LIGHT" />

      {/* Subtle golden-emerald accent star */}
      <svg
        aria-hidden="true"
        viewBox="0 0 64 64"
        fill="none"
        className="pointer-events-none absolute right-12 top-24 h-12 w-12"
      >
        <line x1="32" y1="6" x2="32" y2="58" stroke="#FBBF24" strokeWidth="1.5" strokeOpacity="0.7" />
        <line x1="12" y1="32" x2="52" y2="32" stroke="#FBBF24" strokeWidth="1.5" strokeOpacity="0.7" />
        <circle cx="32" cy="32" r="5" fill="#2ED45A" fillOpacity="0.35" />
        <circle cx="32" cy="32" r="2.5" fill="#FDE68A" />
      </svg>

      {/* Top Brand Lockup */}
      <div className="relative z-10">
        <Link href="/" className="inline-flex items-center gap-3">
          <BrandLogoMark variant="signal" size="lg" />
          <span className="text-[17px] font-bold tracking-tight text-white">{schoolName}</span>
        </Link>
      </div>

      {/* Center Editorial Statement */}
      <div className="relative z-10 max-w-sm space-y-4">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#0B1554]/85 px-3.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#38BDF8]">
          Staff Content Studio
        </span>

        <h2 className="text-[32px] font-bold leading-[1.15] tracking-[-0.025em] text-white xl:text-[36px]">
          Manage programs, campus updates, and your live hero experience.
        </h2>

        <p className="text-sm leading-relaxed text-[#CBD5E1]">
          Role-based staff portal protected by session cookies, audit logging, and strict
          server-side content validation.
        </p>
      </div>

      {/* Bottom Security Caption */}
      <p className="relative z-10 font-mono text-[11px] font-medium tracking-[0.06em] text-slate-400">
        Authorized faculty &amp; editorial staff only &bull; Zero public tracking
      </p>
    </aside>
  );
}

export function LoginForm({
  nextPath,
  schoolName = 'Beyond AI University',
}: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [showPassword, setShowPassword] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [rateLimitSeconds, setRateLimitSeconds] = React.useState<number | null>(null);
  const [timedOut, setTimedOut] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setRateLimitSeconds(null);
    setTimedOut(false);
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      if (response.status === 429) {
        const retryHeader = Number(response.headers.get('Retry-After'));
        setRateLimitSeconds(
          Number.isFinite(retryHeader) && retryHeader > 0 ? Math.ceil(retryHeader) : 165,
        );
        return;
      }

      if (response.status === 504) {
        setTimedOut(true);
        return;
      }

      const payload = (await response.json().catch(() => null)) as
        | { error?: { message?: string } }
        | null;

      if (!response.ok) {
        setErrorMessage(payload?.error?.message ?? 'Invalid email or password');
        return;
      }

      router.push(getSafeNextPath(nextPath));
      router.refresh();
    } catch {
      setErrorMessage('Unable to reach the server. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  if (rateLimitSeconds !== null) {
    return (
      <ErrorStateView
        variant="429"
        schoolName={schoolName}
        retryAfterSeconds={rateLimitSeconds}
        onRetry={() => setRateLimitSeconds(null)}
      />
    );
  }

  if (timedOut) {
    return (
      <ErrorStateView
        variant="504"
        schoolName={schoolName}
        onRetry={() => setTimedOut(false)}
      />
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F4F6FA] px-4 py-10 text-[#040A38] sm:px-8">
      {/* Mobile Brand Header */}
      <Link href="/" className="mb-6 inline-flex items-center gap-2.5 lg:hidden">
        <BrandLogoMark variant="navy" size="md" />
        <span className="text-base font-bold tracking-tight text-[#040A38]">{schoolName}</span>
      </Link>

      {/* Unified Capped Split Container (stays crisp & balanced on ultrawide screens) */}
      <div className="grid w-full max-w-[1040px] overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white shadow-xl shadow-[#040A38]/5 lg:min-h-[620px] lg:grid-cols-[46%_54%]">
        {/* Left Cosmic Editorial Split Panel (Desktop) */}
        <LoginCosmicPanel schoolName={schoolName} />

        {/* Right Clean Sign-In Panel */}
        <main className="flex flex-col items-center justify-center bg-white px-7 py-10 sm:px-12 sm:py-12">
          <div className="flex w-full max-w-[380px] flex-col gap-6">
            {/* Heading */}
            <div className="space-y-1.5">
              <h1 className="text-2xl font-bold tracking-[-0.02em] text-[#040A38] sm:text-[26px]">
                Staff Sign In
              </h1>
              <p className="text-sm leading-5 text-[#4B5563]">
                Sign in with your {schoolName} credentials.
              </p>
            </div>

            {/* Generic Error / Rate-Limit Alert */}
            {errorMessage ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-[#FCA5A5] bg-[#FEE2E2] px-3.5 py-3 text-sm font-medium text-[#991B1B]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#991B1B]" />
                <span>{errorMessage}</span>
              </div>
            ) : null}

            {/* Credentials Form */}
            <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-xs font-semibold text-[#040A38]">
                  Staff Email
                </Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="admin@beyondai.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={isSubmitting}
                  className="h-11 rounded-xl border-[#CBD5E1] bg-white px-3.5 text-sm text-[#040A38] placeholder:text-slate-400 focus-visible:border-[#040A38] focus-visible:ring-[#040A38]/15"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-xs font-semibold text-[#040A38]">
                  Password
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="••••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    disabled={isSubmitting}
                    className="h-11 rounded-xl border-[#CBD5E1] bg-white pl-3.5 pr-11 text-sm text-[#040A38] placeholder:text-slate-400 focus-visible:border-[#040A38] focus-visible:ring-[#040A38]/15"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide credentials' : 'Reveal credentials'}
                    onClick={() => setShowPassword((prev) => !prev)}
                    disabled={isSubmitting}
                    className="absolute right-2.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[#4B5563] transition-colors hover:bg-[#F4F6FA] hover:text-[#040A38]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-2 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#2ED45A] px-6 text-sm font-bold text-[#040A38] transition-colors hover:bg-[#25BA4D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#040A38] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? 'Signing in...' : 'Sign in to Staff CMS'}
                {!isSubmitting ? <ArrowRight className="h-4 w-4" /> : null}
              </button>
            </form>

            {/* Security Footer Note */}
            <p className="border-t border-[#E2E8F0] pt-4 text-center text-[11px] leading-4 text-[#64748B]">
              Protected by 5-attempt rate limiting &amp; HttpOnly sessions.
            </p>
          </div>
        </main>
      </div>

      <Link
        href="/"
        className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#4B5563] transition-colors hover:text-[#040A38]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Return to Public School Site
      </Link>
    </div>
  );
}
