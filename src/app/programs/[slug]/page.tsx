import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AnalyticsTracker } from '@/modules/analytics/components/analytics-tracker';
import { ProgramDetailView } from '@/modules/public/components/program-detail-view';
import {
  getPublicSiteSettings,
  getPublishedProgramBySlug,
  getRelatedPublishedPrograms,
} from '@/modules/public/dal';

export const dynamic = 'force-dynamic';

interface ProgramDetailPageProps {
  params: Promise<{ slug: string }>;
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
  const [program, settings, relatedPrograms] = await Promise.all([
    getPublishedProgramBySlug(slug),
    getPublicSiteSettings(),
    getRelatedPublishedPrograms(slug, 3),
  ]);

  if (!program) {
    notFound();
  }

  return (
    <>
      <AnalyticsTracker
        path={`/programs/${program.slug}`}
        contentType="PROGRAM"
        contentSlug={program.slug}
      />
      <ProgramDetailView
        program={program}
        settings={settings}
        relatedPrograms={relatedPrograms}
      />
    </>
  );
}
