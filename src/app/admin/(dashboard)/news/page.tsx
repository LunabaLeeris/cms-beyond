import { NewsManager } from '@/modules/news/components/news-manager';
import { getNewsForAdmin } from '@/modules/news/service';

export const dynamic = 'force-dynamic';

export default async function AdminNewsPage() {
  const news = await getNewsForAdmin();
  return <NewsManager initialNews={news} />;
}
