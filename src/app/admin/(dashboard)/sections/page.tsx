import { SectionManager } from '@/modules/sections/components/section-manager';
import { getSectionsForAdmin } from '@/modules/sections/service';

export const dynamic = 'force-dynamic';

export default async function AdminSectionsPage() {
  const sections = await getSectionsForAdmin();
  return <SectionManager initialSections={sections} />;
}
