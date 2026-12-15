import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { SettingsEditor } from '@/modules/settings/components/settings-editor';
import { getSettingsBundleForAdmin } from '@/modules/settings/service';
import { getCurrentSession } from '@/server/auth/guard';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect('/admin/login');
  }

  if (session.user.role !== 'ADMIN') {
    return (
      <div className="mx-auto max-w-xl rounded-xl border border-zinc-300 bg-white p-8">
        <div className="mb-3 flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-zinc-900" />
          <Badge variant="default">ADMIN ONLY</Badge>
        </div>
        <h2 className="text-lg font-bold text-zinc-900">Administrator Access Required</h2>
        <p className="mt-2 text-sm text-zinc-600">
          Only administrators can modify global school branding, announcement banners, hero content,
          and campus stats. Your current role is <strong>{session.user.role}</strong>.
        </p>
        <Link
          href="/admin"
          className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-md border border-zinc-500 bg-white px-4 text-sm font-semibold text-zinc-900 hover:bg-zinc-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const { settings, stats } = await getSettingsBundleForAdmin(session.user);

  return <SettingsEditor initialSettings={settings} initialStats={stats} />;
}
