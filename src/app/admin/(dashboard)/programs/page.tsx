import { ProgramsManager } from '@/modules/programs/components/programs-manager';
import { getProgramsForAdmin } from '@/modules/programs/service';

export const dynamic = 'force-dynamic';

export default async function AdminProgramsPage() {
  const programs = await getProgramsForAdmin();
  return <ProgramsManager initialPrograms={programs} />;
}
