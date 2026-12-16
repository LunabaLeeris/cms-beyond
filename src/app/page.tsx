import type { Metadata } from 'next';
import { stripTwinkleTags } from '@/components/shared/twinkle-text';
import { AnalyticsTracker } from '@/modules/analytics/components/analytics-tracker';
import { LandingPageView } from '@/modules/public/components/landing-page-view';
import { getPublicSiteSettings, getPublishedLandingData } from '@/modules/public/dal';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSiteSettings();
  const cleanDescription = stripTwinkleTags(settings.heroSubheadline);

  return {
    title: `${settings.schoolName} — ${settings.tagline}`,
    description: cleanDescription,
    openGraph: {
      title: settings.schoolName,
      description: cleanDescription,
      type: 'website',
    },
  };
}

export default async function PublicLandingPage() {
  const data = await getPublishedLandingData();
  return (
    <>
      <AnalyticsTracker path="/" contentType="LANDING" />
      <LandingPageView data={data} />
    </>
  );
}
