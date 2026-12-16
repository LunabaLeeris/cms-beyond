import { redirect } from 'next/navigation';
import { getSafeNextPath } from '@/lib/safe-next-path';
import { getPublicSiteSettings } from '@/modules/public/dal';
import { getCurrentSession } from '@/server/auth/guard';
import { LoginForm } from './login-form';

interface LoginPageProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function AdminLoginPage({ searchParams }: LoginPageProps) {
  const [params, session, settings] = await Promise.all([
    searchParams,
    getCurrentSession(),
    getPublicSiteSettings(),
  ]);

  if (session) {
    redirect(getSafeNextPath(params.next));
  }

  return <LoginForm nextPath={params.next} schoolName={settings.schoolName} />;
}
