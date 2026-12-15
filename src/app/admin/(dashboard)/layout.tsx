import { redirect } from 'next/navigation';
import { CmsShell } from '@/modules/admin/components/cms-shell';
import { getCurrentSession } from '@/server/auth/guard';

export default async function AdminDashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getCurrentSession();
  if (!session) {
    redirect('/admin/login');
  }

  return <CmsShell user={session.user}>{children}</CmsShell>;
}
