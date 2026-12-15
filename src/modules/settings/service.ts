import 'server-only';
import { revalidatePath } from 'next/cache';
import type { StaffSessionUser } from '@/server/auth/guard';
import {
  createAdminStat,
  deleteAdminStat,
  getAdminSettings,
  listAdminStats,
  replaceAdminStats,
  updateAdminSettings,
  updateAdminStat,
  type AdminCampusStatDTO,
  type AdminSiteSettingsDTO,
} from './dal';
import type {
  CampusStatCreateInput,
  CampusStatsBatchInput,
  CampusStatUpdateInput,
  SiteSettingsUpdateInput,
} from './schema';

function revalidateSiteCaches() {
  try {
    revalidatePath('/');
    revalidatePath('/admin');
    revalidatePath('/admin/settings');
  } catch {
    // Revalidation is a no-op outside a Next.js request lifecycle
  }
}

export async function getSettingsBundleForAdmin(actor: StaffSessionUser): Promise<{
  settings: AdminSiteSettingsDTO;
  stats: AdminCampusStatDTO[];
}> {
  const [settings, stats] = await Promise.all([
    getAdminSettings(actor),
    listAdminStats(actor),
  ]);
  return { settings, stats };
}

export async function saveSettingsForAdmin(
  input: SiteSettingsUpdateInput,
  actor: StaffSessionUser,
): Promise<AdminSiteSettingsDTO> {
  const saved = await updateAdminSettings(input, actor);
  revalidateSiteCaches();
  return saved;
}

export async function getStatsForAdmin(actor: StaffSessionUser): Promise<AdminCampusStatDTO[]> {
  return listAdminStats(actor);
}

export async function addStatForAdmin(
  input: CampusStatCreateInput,
  actor: StaffSessionUser,
): Promise<AdminCampusStatDTO> {
  const created = await createAdminStat(input, actor);
  revalidateSiteCaches();
  return created;
}

export async function editStatForAdmin(
  id: string,
  input: CampusStatUpdateInput,
  actor: StaffSessionUser,
): Promise<AdminCampusStatDTO> {
  const updated = await updateAdminStat(id, input, actor);
  revalidateSiteCaches();
  return updated;
}

export async function removeStatForAdmin(id: string, actor: StaffSessionUser): Promise<void> {
  await deleteAdminStat(id, actor);
  revalidateSiteCaches();
}

export async function saveStatsBatchForAdmin(
  input: CampusStatsBatchInput,
  actor: StaffSessionUser,
): Promise<AdminCampusStatDTO[]> {
  const saved = await replaceAdminStats(input, actor);
  revalidateSiteCaches();
  return saved;
}
