import { redirect } from 'next/navigation';
import { ErrorStateView } from '@/components/shared/error-state-view';
import { StaffUsersManager } from '@/modules/users/components/staff-users-manager';
import { getStaffDirectoryForAdmin } from '@/modules/users/service';
import { getCurrentSession } from '@/server/auth/guard';

export const dynamic = 'force-dynamic';

export default async function AdminUsersPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect('/admin/login');
  }

  if (session.user.role !== 'ADMIN') {
    return (
      <ErrorStateView
        variant="403"
        embedded
        description={`Only administrators can manage staff accounts, assign RBAC roles, or deactivate user sessions. Your current role is ${session.user.role}.`}
      />
    );
  }

  const snapshot = await getStaffDirectoryForAdmin(session.user);

  return <StaffUsersManager initialSnapshot={snapshot} currentUserId={session.user.id} />;
}
