import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AnalyticsTracker } from '@/modules/analytics/components/analytics-tracker';
import { DetailPageShell } from '@/modules/public/components/detail-page-shell';
import {
  getPublicSiteSettings,
  getPublishedNewsBySlug,
  getRelatedPublicItems,
} from '@/modules/public/dal';

export const dynamic = 'force-dynamic';

interface NewsDetailPageProps {
  params: Promise<{ slug: string }>;
}

function formatFullDate(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export async function generateMetadata({ params }: NewsDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const [item, settings] = await Promise.all([
    getPublishedNewsBySlug(slug),
    getPublicSiteSettings(),
  ]);

  if (!item) {
    return { title: `Update Not Found — ${settings.schoolName}` };
  }

  return {
    title: `${item.title} — ${settings.schoolName}`,
    description: item.excerpt,
  };
}

export default async function NewsDetailPage({ params }: NewsDetailPageProps) {
  const { slug } = await params;
  const [item, settings] = await Promise.all([
    getPublishedNewsBySlug(slug),
    getPublicSiteSettings(),
  ]);

  if (!item) {
    notFound();
  }

  const relatedItems = await getRelatedPublicItems(item.slug);
  const publishedLabel = formatFullDate(item.publishedAt);
  const eventLabel = formatFullDate(item.eventDate);

  const facts = [
    { label: 'Category', value: item.type },
    ...(publishedLabel ? [{ label: 'Published', value: publishedLabel }] : []),
    ...(eventLabel ? [{ label: 'Event Date', value: eventLabel }] : []),
    ...(item.eventLocation ? [{ label: 'Location', value: item.eventLocation }] : []),
    { label: 'Contact', value: settings.contactEmail },
  ];

  return (
    <>
      <AnalyticsTracker
        path={`/news/${item.slug}`}
        contentType="NEWS"
        contentSlug={item.slug}
      />
      <DetailPageShell
        settings={settings}
        primaryBadge={item.type}
        secondaryBadge={eventLabel}
        metaText={publishedLabel ? `Published ${publishedLabel}` : null}
        title={item.title}
        lead={item.excerpt}
        imageUrl={item.imageUrl}
        imageAlt={item.imageAlt ?? item.title}
        imagePlaceholderLabel="Campus Update Photo"
        bodyMarkdown={item.bodyMarkdown}
        sidebarTitle={item.type === 'EVENT' ? 'Event Information' : 'Update Details'}
        facts={facts}
        relatedItems={relatedItems}
      />
    </>
  );
}
