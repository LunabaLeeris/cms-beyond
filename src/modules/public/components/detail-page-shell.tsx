import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { SafeImage } from '@/components/shared/safe-image';
import { SafeMarkdown } from '@/components/shared/safe-markdown';
import { Badge } from '@/components/ui/badge';
import { isSafeUrl } from '@/lib/validation/url';
import type { PublicSiteSettingsDTO, RelatedPublicItemDTO } from '@/modules/public/dal';
import { PublicFooter } from './public-footer';
import { PublicHeader } from './public-header';

export interface DetailFactRow {
  label: string;
  value: string;
}

export interface DetailPageShellProps {
  settings: PublicSiteSettingsDTO;
  primaryBadge: string;
  secondaryBadge?: string | null;
  metaText?: string | null;
  title: string;
  lead: string;
  imageUrl?: string | null;
  imageAlt: string;
  imagePlaceholderLabel: string;
  bodyMarkdown: string;
  sidebarTitle: string;
  facts: DetailFactRow[];
  relatedItems: RelatedPublicItemDTO[];
}

export function DetailPageShell({
  settings,
  primaryBadge,
  secondaryBadge,
  metaText,
  title,
  lead,
  imageUrl,
  imageAlt,
  imagePlaceholderLabel,
  bodyMarkdown,
  sidebarTitle,
  facts,
  relatedItems,
}: DetailPageShellProps) {
  const ctaHref = isSafeUrl(settings.admissionsCtaUrl) ? settings.admissionsCtaUrl : '/#programs';
  const isExternalCta = ctaHref.startsWith('http://') || ctaHref.startsWith('https://');

  return (
    <div className="flex min-h-screen flex-col bg-white text-zinc-900">
      <PublicHeader schoolName={settings.schoolName} />

      {/* Breadcrumb Strip */}
      <div className="border-b border-zinc-300 bg-zinc-100">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-5 py-3.5 lg:px-20">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-zinc-900 hover:text-zinc-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
        </div>
      </div>

      <main className="flex-1">
        {/* Header + Feature Image */}
        <section className="mx-auto flex max-w-[1440px] flex-col gap-5 px-5 pb-9 pt-10 lg:px-20 lg:pt-12">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{primaryBadge}</Badge>
            {secondaryBadge ? (
              <Badge variant="outline" className="border-zinc-500 text-zinc-600">
                {secondaryBadge}
              </Badge>
            ) : null}
            {metaText ? <span className="text-xs text-zinc-500">{metaText}</span> : null}
          </div>

          <h1 className="max-w-4xl text-3xl font-bold leading-tight tracking-tight text-zinc-900 sm:text-[40px] sm:leading-[48px]">
            {title}
          </h1>

          <p className="max-w-3xl text-base leading-7 text-zinc-600 sm:text-[17px]">{lead}</p>

          <SafeImage
            src={imageUrl}
            alt={imageAlt}
            placeholderLabel={imagePlaceholderLabel}
            className="mt-1 h-[240px] w-full sm:h-[340px] lg:h-[400px]"
          />
        </section>

        {/* Two-Column Body + Fact Sidebar */}
        <section className="mx-auto grid max-w-[1440px] items-start gap-10 px-5 pb-16 pt-2 lg:grid-cols-[1fr_380px] lg:gap-12 lg:px-20">
          <div className="flex flex-col gap-6">
            <article>
              <SafeMarkdown content={bodyMarkdown} />
            </article>

            {relatedItems.length > 0 ? (
              <div className="space-y-3 border-t border-zinc-200 pt-6">
                <h2 className="text-lg font-bold text-zinc-900">Related Updates &amp; Tracks</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {relatedItems.map((rel) => (
                    <Link
                      key={rel.href}
                      href={rel.href}
                      className="flex flex-col gap-1.5 rounded-lg border border-zinc-300 bg-white p-4 transition-colors hover:bg-zinc-50"
                    >
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                        {rel.meta}
                      </span>
                      <span className="text-sm font-bold text-zinc-900">{rel.title}</span>
                      <span className="inline-flex items-center gap-1 pt-1 text-xs font-semibold text-zinc-900">
                        View Details
                        <ArrowRight className="h-3 w-3" />
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          {/* Sticky Fact Sidebar */}
          <aside className="flex flex-col gap-4 rounded-xl border border-zinc-300 bg-zinc-100 p-6 lg:sticky lg:top-24">
            <h2 className="text-[17px] font-bold text-zinc-900">{sidebarTitle}</h2>

            <dl className="flex flex-col gap-2.5 text-[13px]">
              {facts.map((fact) => (
                <div
                  key={fact.label}
                  className="flex items-start justify-between gap-4 border-b border-zinc-300 pb-2"
                >
                  <dt className="font-medium text-zinc-500">{fact.label}</dt>
                  <dd className="text-right font-semibold text-zinc-900">{fact.value}</dd>
                </div>
              ))}
            </dl>

            <div className="flex flex-col gap-2.5 pt-1">
              {isExternalCta ? (
                <a
                  href={ctaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 w-full items-center justify-center rounded-md bg-zinc-900 px-4 text-sm font-semibold text-white hover:bg-zinc-800"
                >
                  {settings.admissionsCtaLabel}
                </a>
              ) : (
                <Link
                  href={ctaHref}
                  className="inline-flex h-10 w-full items-center justify-center rounded-md bg-zinc-900 px-4 text-sm font-semibold text-white hover:bg-zinc-800"
                >
                  {settings.admissionsCtaLabel}
                </Link>
              )}

              <Link
                href="/#programs"
                className="inline-flex h-10 w-full items-center justify-center rounded-md border border-zinc-600 bg-white px-4 text-sm font-semibold text-zinc-900 hover:bg-zinc-50"
              >
                Explore All Tracks
              </Link>
            </div>

            <p className="text-[11px] leading-4 text-zinc-500">
              Youth-safe: No student account or minor PII collected online.
            </p>
          </aside>
        </section>
      </main>

      <PublicFooter settings={settings} compact />
    </div>
  );
}
