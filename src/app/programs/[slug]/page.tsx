import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AnalyticsTracker } from '@/modules/analytics/components/analytics-tracker';
import { DetailPageShell } from '@/modules/public/components/detail-page-shell';
import {
  getPublicSiteSettings,
  getPublishedProgramBySlug,
  getRelatedPublicItems,
} from '@/modules/public/dal';

export const dynamic = 'force-dynamic';

interface ProgramDetailPageProps {
  params: Promise<{ slug: string }>;
}

function formatMonthYear(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' }).format(date);
}

export async function generateMetadata({ params }: ProgramDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const [program, settings] = await Promise.all([
    getPublishedProgramBySlug(slug),
    getPublicSiteSettings(),
  ]);

  if (!program) {
    return { title: `Program Not Found — ${settings.schoolName}` };
  }

  return {
    title: `${program.title} — ${settings.schoolName}`,
    description: program.summary,
  };
}

export default async function ProgramDetailPage({ params }: ProgramDetailPageProps) {
  const { slug } = await params;
  const [program, settings] = await Promise.all([
    getPublishedProgramBySlug(slug),
    getPublicSiteSettings(),
  ]);

  if (!program) {
    notFound();
  }

  const relatedItems = await getRelatedPublicItems(program.slug);
  const updatedLabel = formatMonthYear(program.updatedAt);

  return (
    <>
      <AnalyticsTracker
        path={`/programs/${program.slug}`}
        contentType="PROGRAM"
        contentSlug={program.slug}
      />
      <DetailPageShell
        settings={settings}
        primaryBadge={program.ageGroup}
        secondaryBadge={program.duration}
        metaText={updatedLabel ? `Updated ${updatedLabel}` : null}
        title={program.title}
        lead={program.summary}
        imageUrl={program.imageUrl}
        imageAlt={program.imageAlt ?? program.title}
        imagePlaceholderLabel="Program Feature Photo"
        bodyMarkdown={program.bodyMarkdown}
        sidebarTitle="Program Details"
        facts={[
          { label: 'Age Group', value: program.ageGroup },
          { label: 'Duration', value: program.duration ?? 'Flexible Cohort' },
          { label: 'Format', value: program.format ?? 'On-Campus Studio' },
          { label: 'Prerequisites', value: 'None Required' },
          { label: 'Admissions Contact', value: settings.contactEmail },
        ]}
        relatedItems={relatedItems}
      />
    </>
  );
}
