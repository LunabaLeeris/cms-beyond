/**
 * Validates the `?next=` query parameter used after Staff CMS login to prevent
 * open-redirect attacks. Only relative `/admin` paths are permitted.
 */
export function getSafeNextPath(raw?: string): string {
  if (!raw || !raw.startsWith('/admin') || raw.startsWith('//') || raw.startsWith('/\\')) {
    return '/admin';
  }
  return raw;
}
