import { getPublishedLandingData } from '@/modules/public/dal';
import { SectionManager } from '@/modules/sections/components/section-manager';
import { getSectionsForAdmin } from '@/modules/sections/service';

export const dynamic = 'force-dynamic';

export default async function AdminSectionsPage() {
  const [sections, landingData] = await Promise.all([
    getSectionsForAdmin(),
    getPublishedLandingData(),
  ]);
  return <SectionManager initialSections={sections} initialLandingData={landingData} />;
}
