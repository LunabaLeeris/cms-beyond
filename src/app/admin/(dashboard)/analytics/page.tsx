import { requireSession } from '@/server/auth/guard';
import { getAnalyticsDashboardData } from '@/modules/analytics/dal';
import { AnalyticsDashboard } from '@/modules/analytics/components/analytics-dashboard';

export const dynamic = 'force-dynamic';

export default async function AdminAnalyticsPage() {
  await requireSession();
  const initialData = await getAnalyticsDashboardData('30d');

  return <AnalyticsDashboard initialData={initialData} />;
}
