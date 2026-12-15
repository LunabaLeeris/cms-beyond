import 'server-only';
import { revalidatePath } from 'next/cache';
import type { StaffSessionUser } from '@/server/auth/guard';
import {
  createAdminProgram,
  deleteAdminProgram,
  getAdminProgramById,
  listAdminPrograms,
  updateAdminProgram,
  type AdminProgramDTO,
} from './dal';
import type { ProgramCreateInput, ProgramUpdateInput } from './schema';

function revalidateProgramCaches(slug?: string) {
  try {
    revalidatePath('/');
    revalidatePath('/admin');
    revalidatePath('/admin/programs');
    if (slug) {
      revalidatePath(`/programs/${slug}`);
    }
  } catch {
    // Revalidation is a no-op outside a Next.js request lifecycle
  }
}

export async function getProgramsForAdmin(): Promise<AdminProgramDTO[]> {
  return listAdminPrograms();
}

export async function getProgramForAdmin(id: string): Promise<AdminProgramDTO> {
  return getAdminProgramById(id);
}

export async function createProgramForAdmin(
  input: ProgramCreateInput,
  actor: StaffSessionUser,
): Promise<AdminProgramDTO> {
  const created = await createAdminProgram(input, actor);
  revalidateProgramCaches(created.slug);
  return created;
}

export async function updateProgramForAdmin(
  id: string,
  input: ProgramUpdateInput,
  actor: StaffSessionUser,
): Promise<AdminProgramDTO> {
  const updated = await updateAdminProgram(id, input, actor);
  revalidateProgramCaches(updated.slug);
  return updated;
}

export async function deleteProgramForAdmin(id: string, actor: StaffSessionUser): Promise<void> {
  const { slug } = await deleteAdminProgram(id, actor);
  revalidateProgramCaches(slug);
}
