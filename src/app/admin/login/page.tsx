import { redirect } from 'next/navigation';
import { getCurrentSession } from '@/server/auth/guard';
import { getSafeNextPath, LoginForm } from './login-form';

interface LoginPageProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function AdminLoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const session = await getCurrentSession();

  if (session) {
    redirect(getSafeNextPath(params.next));
  }

  return <LoginForm nextPath={params.next} />;
}
