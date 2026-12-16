import { redirect } from 'next/navigation';
import { ErrorStateView } from '@/components/shared/error-state-view';
import { AuditLogViewer } from '@/modules/audit/components/audit-log-viewer';
import { listAuditLogsForAdmin } from '@/modules/audit/dal';
import { getCurrentSession } from '@/server/auth/guard';

export const dynamic = 'force-dynamic';

export default async function AdminAuditPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect('/admin/login');
  }

  if (session.user.role !== 'ADMIN') {
    return (
      <ErrorStateView
        variant="403"
        embedded
        description={`Only administrators can inspect or export the Security & Content Audit Log. Your current role is ${session.user.role}.`}
      />
    );
  }

  const initialData = await listAuditLogsForAdmin(session.user, {
    page: 1,
    pageSize: 25,
  });

  return <AuditLogViewer initialData={initialData} />;
}
