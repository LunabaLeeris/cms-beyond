import 'server-only';
import { revalidateTag, unstable_cache } from 'next/cache';

/**
 * Granular cache invalidation tags isolated by domain slice.
 * Mutations invalidate only the specific tags whose underlying tables changed.
 */
export const CACHE_TAGS = {
  SETTINGS: 'cms:settings',
  SECTIONS: 'cms:sections',
  STATS: 'cms:stats',
  PROGRAMS: 'cms:programs',
  NEWS: 'cms:news',
  MEDIA: 'cms:media',
  AUDIT: 'cms:audit',
} as const;

export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS];

/**
 * Executes a read-only data fetcher backed by Next.js tag-based caching.
 * Never wrap authentication or RBAC checks inside this helper — enforce session/role
 * checks before calling cached domain reads.
 */
export async function cachedQuery<T>(
  keyParts: string[],
  tags: CacheTag[],
  fetcher: () => Promise<T>,
  revalidateSeconds = 300,
): Promise<T> {
  if (process.env.NODE_ENV === 'test') {
    return fetcher();
  }

  try {
    const wrapped = unstable_cache(fetcher, keyParts, {
      tags,
      revalidate: revalidateSeconds,
    });
    return await wrapped();
  } catch {
    // Fallback cleanly if invoked outside a Next.js server runtime (e.g. CLI scripts)
    return fetcher();
  }
}

/**
 * Marks one or more domain cache slices dirty so the next read refreshes from PostgreSQL.
 */
export function invalidateTags(...tags: CacheTag[]): void {
  if (process.env.NODE_ENV === 'test') {
    return;
  }

  const uniqueTags = new Set(tags);
  for (const tag of uniqueTags) {
    try {
      revalidateTag(tag);
    } catch {
      // No-op outside a Next.js request lifecycle
    }
  }
}
