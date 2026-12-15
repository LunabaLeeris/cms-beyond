import Link from 'next/link';
import { ShieldCheck, Server, Layers, CheckCircle2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-6 py-16">
      <div className="mb-6 flex items-center gap-2">
        <Badge variant="default">Beyond AI University</Badge>
        <Badge variant="outline">School CMS &amp; Landing Page</Badge>
      </div>

      <h1 className="text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
        Beyond AI University
      </h1>
      <p className="mt-3 max-w-2xl text-base text-zinc-600">
        Preparing kids and young learners to navigate the tech world beyond AI. Core application
        infrastructure, PostgreSQL setup, and API security controls are active.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <Layers className="mb-2 h-5 w-5 text-zinc-700" />
            <CardTitle className="text-base">Modular Architecture</CardTitle>
            <CardDescription>Thin routes in src/app, domain modules in src/modules.</CardDescription>
          </CardHeader>
          <CardContent className="text-xs text-zinc-500">
            settings · sections · programs · news · media · users · audit · analytics
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <Server className="mb-2 h-5 w-5 text-zinc-700" />
            <CardTitle className="text-base">PostgreSQL 16</CardTitle>
            <CardDescription>Dockerized local database bound to 127.0.0.1:5432.</CardDescription>
          </CardHeader>
          <CardContent className="text-xs text-zinc-500">
            Dedicated development and isolated test databases.
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <ShieldCheck className="mb-2 h-5 w-5 text-zinc-700" />
            <CardTitle className="text-base">Security Headers</CardTitle>
            <CardDescription>CSP, X-Frame-Options, nosniff, Referrer-Policy.</CardDescription>
          </CardHeader>
          <CardContent className="text-xs text-zinc-500">
            Non-leaking JSON error envelope with X-Request-Id correlation.
          </CardContent>
        </Card>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Link
          href="/api/v1/health"
          className="inline-flex h-10 items-center gap-2 rounded-md bg-zinc-900 px-4 text-sm font-medium text-white transition-colors hover:bg-zinc-800"
        >
          <CheckCircle2 className="h-4 w-4" />
          Check GET /api/v1/health
        </Link>
      </div>
    </main>
  );
}
