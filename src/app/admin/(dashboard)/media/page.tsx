import { requireSession } from '@/server/auth/guard';
import { getCachedMediaLibrary } from '@/modules/media/dal';
import { MediaLibrary } from '@/modules/media/components/media-library';

export const dynamic = 'force-dynamic';

export default async function AdminMediaPage() {
  await requireSession();
  const snapshot = await getCachedMediaLibrary();

  return <MediaLibrary initialSnapshot={snapshot} />;
}
