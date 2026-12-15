import { ForbiddenError } from '@/server/http/errors';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function normalizeOrigin(raw: string): string | null {
  try {
    return new URL(raw).origin.toLowerCase();
  } catch {
    return null;
  }
}

function getAllowedOrigins(request: Request): Set<string> {
  const allowed = new Set<string>();

  const configuredUrls = [process.env.NEXT_PUBLIC_APP_URL, process.env.BETTER_AUTH_URL];
  for (const url of configuredUrls) {
    if (url) {
      const normalized = normalizeOrigin(url);
      if (normalized) allowed.add(normalized);
    }
  }

  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (host) {
    const proto =
      request.headers.get('x-forwarded-proto') ??
      (request.url.startsWith('https://') ? 'https' : 'http');
    const derived = normalizeOrigin(`${proto}://${host}`);
    if (derived) allowed.add(derived);
  }

  const requestOrigin = normalizeOrigin(request.url);
  if (requestOrigin) {
    allowed.add(requestOrigin);
  }

  return allowed;
}

/**
 * Verifies Origin (or Referer fallback) on state-changing requests to defend
 * cookie-authenticated endpoints against Cross-Site Request Forgery (CSRF).
 */
export function assertSameOrigin(request: Request): void {
  if (SAFE_METHODS.has(request.method.toUpperCase())) {
    return;
  }

  const originHeader = request.headers.get('origin');
  const refererHeader = request.headers.get('referer');

  // If neither Origin nor Referer is present in a browser cross-site fetch, reject
  // unless running in non-browser server/test contexts where Sec-Fetch-Site is absent
  // and explicit Origin was not supplied.
  const secFetchSite = request.headers.get('sec-fetch-site');
  if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'none') {
    throw new ForbiddenError('Cross-site request blocked');
  }

  const candidateRaw = originHeader ?? refererHeader;
  if (!candidateRaw) {
    if (secFetchSite === 'same-origin') {
      return;
    }
    throw new ForbiddenError('Missing request origin header');
  }

  const candidateOrigin = normalizeOrigin(candidateRaw);
  const allowedOrigins = getAllowedOrigins(request);

  if (!candidateOrigin || !allowedOrigins.has(candidateOrigin)) {
    throw new ForbiddenError('Invalid request origin');
  }
}
