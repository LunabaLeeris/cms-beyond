import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export default function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-6 py-16 text-center">
      <Badge variant="outline" className="mb-4 border-zinc-500 text-zinc-600">
        404 • Page Not Found
      </Badge>
      <h1 className="text-3xl font-bold tracking-tight text-zinc-900">
        We couldn&apos;t find that page
      </h1>
      <p className="mt-3 text-sm leading-6 text-zinc-600">
        The program, campus update, or page you requested is unavailable or has not been published.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex h-10 items-center gap-1.5 rounded-md bg-zinc-900 px-5 text-sm font-semibold text-white hover:bg-zinc-800"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Beyond AI University
      </Link>
    </main>
  );
}
