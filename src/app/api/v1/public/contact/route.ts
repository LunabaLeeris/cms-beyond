import { NextRequest } from 'next/server';
import { createContactInquiry } from '@/modules/contact/dal';
import { BadRequestError, RateLimitError } from '@/server/http/errors';
import { handleRouteError, okJson } from '@/server/http/response';
import { assertSameOrigin } from '@/server/security/csrf';
import { contactRateLimiter, extractClientIp } from '@/server/security/rate-limit';

/**
 * Public parent/guardian campus inquiry endpoint.
 * Enforces same-origin checks, 5 req / 15m sliding-window rate limit,
 * payload size bounds, and strict Zod validation (including 18+ adult consent).
 */
export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);

    const clientIp = extractClientIp(request.headers);
    const limit = contactRateLimiter.consume(clientIp);
    if (!limit.allowed) {
      throw new RateLimitError(
        'Too many contact submissions. Please wait a few minutes before sending another message.',
        limit.retryAfterSeconds,
      );
    }

    const rawText = await request.text();
    if (!rawText || rawText.length > 8192) {
      throw new BadRequestError('Contact payload is missing or exceeds maximum size.');
    }

    let parsedBody: unknown;
    try {
      parsedBody = JSON.parse(rawText);
    } catch {
      throw new BadRequestError('Contact payload must be valid JSON.');
    }

    const created = await createContactInquiry(parsedBody);
    return okJson(created, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}
