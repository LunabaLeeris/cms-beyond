import { NextRequest } from 'next/server';
import { BadRequestError, RateLimitError } from '@/server/http/errors';
import { handleRouteError, okJson } from '@/server/http/response';
import { assertSameOrigin } from '@/server/security/csrf';
import { analyticsRateLimiter, extractClientIp } from '@/server/security/rate-limit';
import { recordAnalyticsEvent } from '@/modules/analytics/dal';

/**
 * Privacy-first public analytics ingestion endpoint.
 * Sets zero cookies, stores zero IP addresses or user identifiers,
 * enforces same-origin + 60 req/min rate limit, and validates strictly via Zod.
 */
export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);

    // in-memory rate-limit check only — IP is never persisted to PostgreSQL
    const clientIp = extractClientIp(request.headers);
    const limit = analyticsRateLimiter.consume(clientIp);
    if (!limit.allowed) {
      throw new RateLimitError(
        'Analytics rate limit exceeded. Please slow down.',
        limit.retryAfterSeconds,
      );
    }

    const rawText = await request.text();
    if (!rawText || rawText.length > 2048) {
      throw new BadRequestError('Analytics payload is missing or too large.');
    }

    let parsedBody: unknown;
    try {
      parsedBody = JSON.parse(rawText);
    } catch {
      throw new BadRequestError('Analytics payload must be valid JSON.');
    }

    await recordAnalyticsEvent(parsedBody);
    return okJson({ accepted: true }, { status: 202 });
  } catch (err) {
    return handleRouteError(err);
  }
}
