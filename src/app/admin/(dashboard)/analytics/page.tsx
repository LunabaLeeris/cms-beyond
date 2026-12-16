import { redirect } from 'next/navigation';
import { requireSession } from '@/server/auth/guard';

export const dynamic = 'force-dynamic';

/**
 * Analytics is unified into the main Overview & Analytics (/admin) workspace.
 * Redirects preserve backwards compatibility for any direct bookmarks.
 */
export default async function AdminAnalyticsRedirectPage() {
  await requireSession();
  redirect('/admin');
}
