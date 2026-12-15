import { redirect } from 'next/navigation';
import { DashboardOverview } from '@/modules/admin/components/dashboard-overview';
import { getAdminDashboardData } from '@/modules/admin/dal';
import { getCurrentSession } from '@/server/auth/guard';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect('/admin/login');
  }

  const data = await getAdminDashboardData();
  return <DashboardOverview data={data} user={session.user} />;
}
