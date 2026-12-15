'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { SafeImage } from '@/components/shared/safe-image';
import { Badge } from '@/components/ui/badge';
import type { PublicNewsDTO } from '@/modules/public/dal';

export interface NewsSectionProps {
  heading: string;
  subtitle: string;
  news: PublicNewsDTO[];
}

const NEWS_FILTERS = [
  { key: 'ALL', label: 'All' },
  { key: 'NEWS', label: 'News' },
  { key: 'EVENT', label: 'Event' },
  { key: 'ANNOUNCEMENT', label: 'Announcement' },
] as const;

function formatShortDate(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function NewsSection({ heading, subtitle, news }: NewsSectionProps) {
  const [selectedType, setSelectedType] = React.useState<string>('ALL');

  const filteredNews = React.useMemo(() => {
    if (selectedType === 'ALL') return news;
    return news.filter((item) => item.type === selectedType);
  }, [news, selectedType]);

  return (
    <section
      id="news"
      data-section-key="NEWS"
      className="border-y border-zinc-300 bg-zinc-100 py-14 lg:py-16"
    >
      <div className="mx-auto flex max-w-[1440px] flex-col gap-7 px-5 lg:px-20">
        <div className="space-y-2">
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900 sm:text-[32px] sm:leading-10">
            {heading}
          </h2>
          <p className="max-w-3xl text-base text-zinc-600">{subtitle}</p>
        </div>

        {/* Category Filter Pills */}
        <div
          role="group"
          aria-label="Filter campus updates by category"
          className="flex flex-wrap gap-2"
        >
          {NEWS_FILTERS.map((filter) => {
            const isActive = selectedType === filter.key;
            return (
              <button
                key={filter.key}
                type="button"
                aria-pressed={isActive}
                onClick={() => setSelectedType(filter.key)}
                className={
                  isActive
                    ? 'rounded-full bg-zinc-900 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors'
                    : 'rounded-full border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-900 transition-colors hover:bg-zinc-200'
                }
              >
                {filter.label}
              </button>
            );
          })}
        </div>

        {filteredNews.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-10 text-center text-sm text-zinc-600">
            No published updates in this category yet.
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-3">
            {filteredNews.map((item) => {
              const dateLabel = formatShortDate(item.eventDate ?? item.publishedAt);
              const metaLine = [dateLabel, item.eventLocation].filter(Boolean).join(' • ');

              return (
                <article
                  key={item.id}
                  className="flex flex-col gap-3 rounded-xl border border-zinc-300 bg-white p-5"
                >
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.imageAlt ?? item.title}
                    placeholderLabel="News Photo"
                    className="h-[150px] w-full"
                  />

                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className="border-zinc-500 text-zinc-600">
                      {item.type}
                    </Badge>
                    {metaLine ? <span className="text-xs text-zinc-500">{metaLine}</span> : null}
                  </div>

                  <h3 className="text-lg font-bold leading-6 text-zinc-900">{item.title}</h3>
                  <p className="flex-1 text-sm leading-5 text-zinc-600">{item.excerpt}</p>

                  <Link
                    href={`/news/${item.slug}`}
                    data-analytics-click="true"
                    data-analytics-type="NEWS"
                    data-analytics-slug={item.slug}
                    data-analytics-path={`/news/${item.slug}`}
                    className="inline-flex items-center gap-1.5 pt-1 text-[13px] font-semibold text-zinc-900 hover:text-zinc-600"
                  >
                    Read More
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
