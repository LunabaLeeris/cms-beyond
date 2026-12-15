import 'server-only';
import { revalidatePath } from 'next/cache';
import type { StaffSessionUser } from '@/server/auth/guard';
import {
  listAdminSections,
  updateLandingSections,
  type AdminLandingSectionDTO,
} from './dal';
import type { LandingSectionsUpdateInput } from './schema';

export async function getSectionsForAdmin(): Promise<AdminLandingSectionDTO[]> {
  return listAdminSections();
}

export async function saveLandingSections(
  input: LandingSectionsUpdateInput,
  actor: StaffSessionUser,
): Promise<AdminLandingSectionDTO[]> {
  const sections = await updateLandingSections(input, actor);

  try {
    revalidatePath('/');
    revalidatePath('/admin');
    revalidatePath('/admin/sections');
  } catch {
    // Revalidation is a no-op outside a Next.js request lifecycle
  }

  return sections;
}
