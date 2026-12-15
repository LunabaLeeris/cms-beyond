import 'server-only';
import { Role } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { assertStaffRole, type StaffSessionUser } from '@/server/auth/guard';
import { CACHE_TAGS, cachedQuery, invalidateTags, type CacheTag } from '@/server/cache/tags';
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

function revalidateSiteCaches(...tags: CacheTag[]) {
  invalidateTags(...tags, CACHE_TAGS.AUDIT);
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
  // Always verify ADMIN RBAC before reading cached settings slices
  assertStaffRole(actor, Role.ADMIN);
  const [settings, stats] = await Promise.all([
    cachedQuery(['admin:settings'], [CACHE_TAGS.SETTINGS], () => getAdminSettings(actor)),
    cachedQuery(['admin:stats'], [CACHE_TAGS.STATS], () => listAdminStats(actor)),
  ]);
  return { settings, stats };
}

export async function saveSettingsForAdmin(
  input: SiteSettingsUpdateInput,
  actor: StaffSessionUser,
): Promise<AdminSiteSettingsDTO> {
  const saved = await updateAdminSettings(input, actor);
  revalidateSiteCaches(CACHE_TAGS.SETTINGS, CACHE_TAGS.MEDIA);
  return saved;
}

export async function getStatsForAdmin(actor: StaffSessionUser): Promise<AdminCampusStatDTO[]> {
  assertStaffRole(actor, Role.ADMIN);
  return cachedQuery(['admin:stats'], [CACHE_TAGS.STATS], () => listAdminStats(actor));
}

export async function addStatForAdmin(
  input: CampusStatCreateInput,
  actor: StaffSessionUser,
): Promise<AdminCampusStatDTO> {
  const created = await createAdminStat(input, actor);
  revalidateSiteCaches(CACHE_TAGS.STATS);
  return created;
}

export async function editStatForAdmin(
  id: string,
  input: CampusStatUpdateInput,
  actor: StaffSessionUser,
): Promise<AdminCampusStatDTO> {
  const updated = await updateAdminStat(id, input, actor);
  revalidateSiteCaches(CACHE_TAGS.STATS);
  return updated;
}

export async function removeStatForAdmin(id: string, actor: StaffSessionUser): Promise<void> {
  await deleteAdminStat(id, actor);
  revalidateSiteCaches(CACHE_TAGS.STATS);
}

export async function saveStatsBatchForAdmin(
  input: CampusStatsBatchInput,
  actor: StaffSessionUser,
): Promise<AdminCampusStatDTO[]> {
  const saved = await replaceAdminStats(input, actor);
  revalidateSiteCaches(CACHE_TAGS.STATS);
  return saved;
}
