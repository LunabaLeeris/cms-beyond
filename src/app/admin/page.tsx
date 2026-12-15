import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ExternalLink, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getCurrentSession } from '@/server/auth/guard';
import { SignOutButton } from './sign-out-button';

export default async function AdminHomePage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect('/admin/login');
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-6 py-12">
      <Card className="border-zinc-300 shadow-none">
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Badge variant="default">Beyond AI University CMS</Badge>
              <Badge variant="outline">{session.user.role}</Badge>
            </div>
            <CardTitle className="text-2xl">Welcome, {session.user.name}</CardTitle>
            <CardDescription>{session.user.email}</CardDescription>
          </div>
          <SignOutButton />
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-md border border-zinc-200 bg-zinc-50 p-3.5 text-sm text-zinc-700">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-zinc-900" />
            <span>
              Your database-backed staff session is verified server-side. Signing out immediately
              revokes your session token in PostgreSQL.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-3 text-sm font-medium text-zinc-900 hover:bg-zinc-50"
            >
              View Public Site
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/api/v1/auth/me"
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-zinc-900 px-3 text-sm font-medium text-white hover:bg-zinc-800"
            >
              Inspect GET /api/v1/auth/me
            </Link>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
