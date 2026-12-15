import 'server-only';
import { revalidatePath } from 'next/cache';
import { CACHE_TAGS, cachedQuery, invalidateTags } from '@/server/cache/tags';
import type { StaffSessionUser } from '@/server/auth/guard';
import {
  listAdminSections,
  updateLandingSections,
  type AdminLandingSectionDTO,
} from './dal';
import type { LandingSectionsUpdateInput } from './schema';

export async function getSectionsForAdmin(): Promise<AdminLandingSectionDTO[]> {
  return cachedQuery(['admin:sections'], [CACHE_TAGS.SECTIONS], () => listAdminSections());
}

export async function saveLandingSections(
  input: LandingSectionsUpdateInput,
  actor: StaffSessionUser,
): Promise<AdminLandingSectionDTO[]> {
  const sections = await updateLandingSections(input, actor);

  invalidateTags(CACHE_TAGS.SECTIONS, CACHE_TAGS.AUDIT);

  try {
    revalidatePath('/');
    revalidatePath('/admin');
    revalidatePath('/admin/sections');
  } catch {
    // Revalidation is a no-op outside a Next.js request lifecycle
  }

  return sections;
}
