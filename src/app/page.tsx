import type { Metadata } from 'next';
import { AnalyticsTracker } from '@/modules/analytics/components/analytics-tracker';
import { LandingPageView } from '@/modules/public/components/landing-page-view';
import { getPublicSiteSettings, getPublishedLandingData } from '@/modules/public/dal';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSiteSettings();
  return {
    title: `${settings.schoolName} — ${settings.tagline}`,
    description: settings.heroSubheadline,
    openGraph: {
      title: settings.schoolName,
      description: settings.heroSubheadline,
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
