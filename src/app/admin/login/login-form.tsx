'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowLeft, Lock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export interface LoginFormProps {
  nextPath?: string;
}

export function getSafeNextPath(raw?: string): string {
  if (!raw || !raw.startsWith('/admin') || raw.startsWith('//') || raw.startsWith('/\\')) {
    return '/admin';
  }
  return raw;
}

export function LoginForm({ nextPath }: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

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

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-zinc-100 px-4 py-12">
      <div className="w-full max-w-[440px] rounded-xl border border-zinc-300 bg-white p-9">
        <div className="flex flex-col gap-5">
          {/* Brand Row */}
          <div className="flex items-center gap-2.5">
            <div
              aria-hidden="true"
              className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-md bg-zinc-900 text-xs font-bold text-white"
            >
              BA
            </div>
            <span className="text-base font-bold text-zinc-900">Beyond AI University</span>
            <Badge variant="outline" className="border-zinc-500 text-zinc-600">
              Staff CMS
            </Badge>
          </div>

          {/* Heading */}
          <div className="space-y-1.5">
            <h1 className="text-[22px] font-bold leading-8 text-zinc-900">
              Sign in to Staff Portal
            </h1>
            <p className="text-[13px] leading-5 text-zinc-500">
              Manage the public landing page, programs, news, and media assets.
            </p>
          </div>

          {/* Generic Error / Rate-Limit Alert */}
          {errorMessage ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-dashed border-zinc-500 bg-zinc-100 px-3 py-2.5 text-sm text-zinc-900"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-zinc-800" />
              <span>{errorMessage}</span>
            </div>
          ) : null}

          {/* Credentials Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            <div className="space-y-1">
              <Label htmlFor="email" className="text-xs font-semibold text-zinc-900">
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
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="password" className="text-xs font-semibold text-zinc-900">
                Password
              </Label>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={isSubmitting}
              />
            </div>

            <Button type="submit" className="mt-1 w-full" disabled={isSubmitting}>
              <Lock className="h-4 w-4" />
              {isSubmitting ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          {/* Security Footer Note */}
          <div className="border-t border-zinc-200 pt-2.5 text-[11px] leading-4 text-zinc-500">
            <p className="font-medium">
              Protected by HTTP-only database sessions • RBAC (ADMIN / EDITOR)
            </p>
            <p>Demo staff credentials are documented in README.md.</p>
          </div>
        </div>
      </div>

      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-zinc-900 hover:text-zinc-600"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Return to Public School Site (/)
      </Link>
    </div>
  );
}
