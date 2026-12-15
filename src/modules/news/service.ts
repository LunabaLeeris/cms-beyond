import 'server-only';
import { revalidatePath } from 'next/cache';
import { CACHE_TAGS, cachedQuery, invalidateTags } from '@/server/cache/tags';
import type { StaffSessionUser } from '@/server/auth/guard';
import {
  createAdminNews,
  deleteAdminNews,
  getAdminNewsById,
  listAdminNews,
  updateAdminNews,
  type AdminNewsDTO,
} from './dal';
import type { NewsCreateInput, NewsUpdateInput } from './schema';

function revalidateNewsCaches(slug?: string) {
  invalidateTags(CACHE_TAGS.NEWS, CACHE_TAGS.MEDIA, CACHE_TAGS.AUDIT);
  try {
    revalidatePath('/');
    revalidatePath('/admin');
    revalidatePath('/admin/news');
    if (slug) {
      revalidatePath(`/news/${slug}`);
    }
  } catch {
    // Revalidation is a no-op outside a Next.js request lifecycle
  }
}

export async function getNewsForAdmin(): Promise<AdminNewsDTO[]> {
  return cachedQuery(['admin:news'], [CACHE_TAGS.NEWS], () => listAdminNews());
}

export async function getNewsItemForAdmin(id: string): Promise<AdminNewsDTO> {
  return getAdminNewsById(id);
}

export async function createNewsForAdmin(
  input: NewsCreateInput,
  actor: StaffSessionUser,
): Promise<AdminNewsDTO> {
  const created = await createAdminNews(input, actor);
  revalidateNewsCaches(created.slug);
  return created;
}

export async function updateNewsForAdmin(
  id: string,
  input: NewsUpdateInput,
  actor: StaffSessionUser,
): Promise<AdminNewsDTO> {
  const updated = await updateAdminNews(id, input, actor);
  revalidateNewsCaches(updated.slug);
  return updated;
}

export async function deleteNewsForAdmin(id: string, actor: StaffSessionUser): Promise<void> {
  const { slug } = await deleteAdminNews(id, actor);
  revalidateNewsCaches(slug);
}
