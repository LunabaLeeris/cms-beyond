import { describe, expect, it } from 'vitest';
import { GET as getHealth } from '@/app/api/v1/health/route';
import { ForbiddenError, RateLimitError, ValidationError } from '@/server/http/errors';
import { handleRouteError } from '@/server/http/response';
import { buildSecurityHeaders } from '@/server/security/headers';

describe('Foundation: security headers, error envelope, and health endpoint', () => {
  it('GET /api/v1/health returns 200 OK with requestId and no-store cache header', async () => {
    const res = await getHealth();
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('x-request-id')).toMatch(/^req_/);

    const body = await res.json();
    expect(body.status).toBe('ok');
    expect(body.service).toBe('beyond-ai-university-cms');
    expect(body.requestId).toBe(res.headers.get('x-request-id'));
  });

  it('buildSecurityHeaders returns required security headers for production', () => {
    const headers = buildSecurityHeaders({ isProduction: true });
    const map = new Map(headers.map((h) => [h.key, h.value]));

    expect(map.get('X-Frame-Options')).toBe('DENY');
    expect(map.get('X-Content-Type-Options')).toBe('nosniff');
    expect(map.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    expect(map.get('Permissions-Policy')).toContain('camera=()');

    const csp = map.get('Content-Security-Policy') ?? '';
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).not.toContain('unsafe-eval');
  });

  it('handleRouteError serializes AppError into standardized envelope with field details', async () => {
    const err = new ValidationError('Invalid input', [
      { field: 'heroCtaUrl', message: 'Unsafe URL protocol' },
    ]);
    const res = handleRouteError(err, 'req_test_123');

    expect(res.status).toBe(422);
    expect(res.headers.get('x-request-id')).toBe('req_test_123');

    const body = await res.json();
    expect(body).toEqual({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid input',
        details: [{ field: 'heroCtaUrl', message: 'Unsafe URL protocol' }],
        requestId: 'req_test_123',
        timestamp: expect.any(String),
      },
    });
  });

  it('handleRouteError attaches Retry-After header for RateLimitError and omits stack on unknown errors', async () => {
    const rateRes = handleRouteError(new RateLimitError('Slow down', 300), 'req_rate_1');
    expect(rateRes.status).toBe(429);
    expect(rateRes.headers.get('retry-after')).toBe('300');

    const forbiddenRes = handleRouteError(new ForbiddenError('Admin only'), 'req_forb_1');
    expect(forbiddenRes.status).toBe(403);

    const internalRes = handleRouteError(
      new Error('FATAL: password authentication failed for user beyond_ai'),
      'req_err_1',
    );
    expect(internalRes.status).toBe(500);
    const body = await internalRes.json();
    expect(body.error.code).toBe('INTERNAL_ERROR');
    expect(body.error.message).toBe('An unexpected error occurred.');
    expect(JSON.stringify(body)).not.toContain('password authentication failed');
  });
});
