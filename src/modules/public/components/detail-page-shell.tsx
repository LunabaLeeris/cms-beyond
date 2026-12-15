import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { SafeMarkdown } from '@/components/shared/safe-markdown';
import { isSafeUrl } from '@/lib/validation/url';
import type {
  PublicNewsDTO,
  PublicSiteSettingsDTO,
  RelatedPublicItemDTO,
} from '@/modules/public/dal';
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
  relatedItems?: RelatedPublicItemDTO[];
  relatedNews?: PublicNewsDTO[];
}

function formatShortDate(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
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
  relatedItems = [],
  relatedNews = [],
}: DetailPageShellProps) {
  const ctaHref = isSafeUrl(settings.admissionsCtaUrl) ? settings.admissionsCtaUrl : '/#programs';
  const isExternalCta = ctaHref.startsWith('http://') || ctaHref.startsWith('https://');
  const validImg = imageUrl && isSafeUrl(imageUrl) && !imageUrl.startsWith('#') ? imageUrl : null;

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#040A38]">
      <PublicHeader schoolName={settings.schoolName} />

      <main className="flex-1">
        {/* Clean White Editorial Header */}
        <section className="mx-auto flex max-w-[1440px] flex-col gap-4 px-5 pb-8 pt-8 lg:px-20 lg:pt-12">
          <div className="mb-1 flex items-center justify-between">
            <Link
              href="/#news"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F4F6FA] px-3.5 py-1.5 text-xs font-semibold text-[#040A38] transition-colors hover:border-[#CBD5E1] hover:bg-slate-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Campus Updates
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center rounded-full bg-[#040A38] px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-white">
              {primaryBadge}
            </span>
            {secondaryBadge ? (
              <span className="inline-flex items-center rounded-lg bg-[#ECFDF5] px-2.5 py-1 font-mono text-xs font-bold text-[#14532D]">
                {secondaryBadge}
              </span>
            ) : null}
            {metaText ? (
              <span className="text-xs font-medium text-[#4B5563]">{metaText}</span>
            ) : null}
          </div>

          <h1 className="max-w-4xl text-3xl font-bold leading-[1.15] tracking-[-0.025em] text-[#040A38] sm:text-[42px]">
            {title}
          </h1>

          <p className="max-w-3xl text-base leading-7 text-[#4B5563] sm:text-[17px]">{lead}</p>

          {/* Soft-Sky Illustration / Cover Frame */}
          <div className="mt-2 flex h-[240px] w-full items-center justify-center overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#DDF0FF] sm:h-[320px] lg:h-[380px]">
            {validImg ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={validImg}
                alt={imageAlt}
                className="h-full w-full object-contain p-4"
              />
            ) : (
              <span className="rounded-full border border-[#040A38]/15 bg-white/90 px-4 py-1.5 font-mono text-xs font-medium uppercase tracking-[0.06em] text-[#040A38]">
                {imagePlaceholderLabel}
              </span>
            )}
          </div>
        </section>

        {/* Two-Column Article + Space Navy Info Rail */}
        <section className="mx-auto grid max-w-[1440px] items-start gap-10 px-5 pb-12 pt-2 lg:grid-cols-[1fr_360px] lg:gap-12 lg:px-20">
          <div className="flex flex-col gap-8">
            <article>
              <SafeMarkdown content={bodyMarkdown} />
            </article>

            {relatedNews.length === 0 && relatedItems.length > 0 ? (
              <div className="space-y-4 border-t border-[#E2E8F0] pt-8">
                <h2 className="text-lg font-bold tracking-tight text-[#040A38]">
                  Related Updates &amp; Tracks
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {relatedItems.map((rel) => (
                    <Link
                      key={rel.href}
                      href={rel.href}
                      className="group flex flex-col gap-1.5 rounded-2xl border border-[#E2E8F0] bg-[#F4F6FA] p-5 transition-colors hover:border-[#040A38] hover:bg-white"
                    >
                      <span className="font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-[#14532D]">
                        {rel.meta}
                      </span>
                      <span className="text-sm font-bold text-[#040A38]">{rel.title}</span>
                      <span className="inline-flex items-center gap-1 pt-1 text-xs font-semibold text-[#040A38] group-hover:text-[#14532D]">
                        View Details
                        <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          {/* Space Navy Sticky Fact Sidebar */}
          <aside className="flex flex-col gap-5 rounded-2xl bg-[#040A38] p-6 text-white lg:sticky lg:top-24">
            <h2 className="text-lg font-bold tracking-tight text-white">{sidebarTitle}</h2>

            <dl className="flex flex-col gap-2.5 text-xs">
              {facts.map((fact) => (
                <div
                  key={fact.label}
                  className="flex items-start justify-between gap-4 border-b border-white/10 pb-2.5 last:border-b-0 last:pb-0"
                >
                  <dt className="text-slate-400">{fact.label}</dt>
                  <dd className="text-right font-semibold text-white">{fact.value}</dd>
                </div>
              ))}
            </dl>

            <div className="flex flex-col gap-2.5 pt-1">
              {isExternalCta ? (
                <a
                  href={ctaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-[#2ED45A] px-4 text-sm font-bold text-[#040A38] transition-colors hover:bg-[#25BA4D]"
                >
                  {settings.admissionsCtaLabel}
                  <ArrowRight className="h-4 w-4" />
                </a>
              ) : (
                <Link
                  href={ctaHref}
                  className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-[#2ED45A] px-4 text-sm font-bold text-[#040A38] transition-colors hover:bg-[#25BA4D]"
                >
                  {settings.admissionsCtaLabel}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}

              <Link
                href="/#programs"
                className="inline-flex h-10 w-full items-center justify-center rounded-full border border-white/25 bg-[#0B1554] px-4 text-xs font-semibold text-white transition-colors hover:border-white/45"
              >
                Explore All Tracks
              </Link>
            </div>

            <p className="font-mono text-[10px] leading-4 text-slate-400">
              Youth-safe: No student account or minor PII collected online.
            </p>
          </aside>
        </section>

        {/* Full-Width Bottom Showcase: More Campus Updates & Events (Up to 3 Visual Cards + "See more") */}
        {relatedNews.length > 0 ? (
          <section
            aria-labelledby="more-campus-updates-heading"
            className="mx-auto max-w-[1440px] px-5 pb-16 pt-2 lg:px-20"
          >
            <div className="border-t border-[#E2E8F0] pt-12">
              <div className="mb-6">
                <span className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#14532D]">
                  Continue Reading
                </span>
                <h2
                  id="more-campus-updates-heading"
                  className="mt-1 text-2xl font-bold tracking-[-0.02em] text-[#040A38]"
                >
                  More Campus Updates &amp; Events
                </h2>
              </div>

              <div className="grid grid-cols-1 items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-[repeat(3,minmax(0,1fr))_auto]">
                {relatedNews.slice(0, 3).map((rel) => {
                  const relImg =
                    rel.imageUrl && isSafeUrl(rel.imageUrl) && !rel.imageUrl.startsWith('#')
                      ? rel.imageUrl
                      : null;
                  const relDate = formatShortDate(rel.eventDate ?? rel.publishedAt);

                  return (
                    <Link
                      key={rel.id}
                      href={`/news/${rel.slug}`}
                      data-analytics-click="true"
                      data-analytics-type="NEWS"
                      data-analytics-slug={rel.slug}
                      data-analytics-path={`/news/${rel.slug}`}
                      className="group flex flex-col gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 transition-all duration-200 hover:border-[#040A38]/40 hover:shadow-md hover:shadow-[#040A38]/5"
                    >
                      <div className="relative flex h-[152px] w-full items-center justify-center overflow-hidden rounded-xl bg-[#DDF0FF] p-3">
                        {relImg ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={relImg}
                            alt={rel.imageAlt ?? rel.title}
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <span className="rounded-full border border-[#040A38]/15 bg-white/90 px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-[#040A38]">
                            {rel.type}
                          </span>
                        )}
                        <div className="pointer-events-none absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-1.5">
                          <span className="inline-flex items-center rounded-full bg-white/95 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#040A38]">
                            {rel.type}
                          </span>
                          {relDate ? (
                            <span className="inline-flex items-center rounded-full bg-[#040A38]/85 px-2 py-0.5 font-mono text-[10px] font-bold text-[#2ED45A]">
                              {relDate}
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col gap-1.5">
                        <h3 className="text-base font-bold leading-snug tracking-tight text-[#040A38] group-hover:text-[#0B1554]">
                          {rel.title}
                        </h3>
                        <p className="line-clamp-2 text-xs leading-5 text-[#4B5563]">
                          {rel.excerpt}
                        </p>
                      </div>

                      <span className="inline-flex items-center gap-1 pt-1 text-xs font-bold text-[#040A38] group-hover:text-[#14532D]">
                        Read article
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </Link>
                  );
                })}

                {/* Minimal right-side "See more" link with plain dark arrow gliding together */}
                <Link
                  href="/#news"
                  className="inline-flex items-center justify-center gap-1.5 self-center px-3 py-2 text-[#040A38] transition-transform duration-200 hover:translate-x-1 lg:flex-col"
                >
                  <ArrowRight className="h-6 w-6 text-[#040A38]" />
                  <span className="whitespace-nowrap text-sm font-semibold tracking-tight text-[#040A38]">
                    See more
                  </span>
                </Link>
              </div>
            </div>
          </section>
        ) : null}
      </main>

      <PublicFooter settings={settings} compact />
    </div>
  );
}
