'use client';

import { usePathname } from 'next/navigation';
import { AdminPageSkeleton } from '@/modules/admin/components/admin-page-skeleton';

export default function AdminDashboardLoading() {
  const pathname = usePathname();
  return <AdminPageSkeleton route={pathname} />;
}
