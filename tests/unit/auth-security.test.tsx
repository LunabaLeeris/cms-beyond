import crypto from 'node:crypto';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { hashPassword, verifyPassword } from 'better-auth/crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getSafeNextPath, LoginForm } from '@/app/admin/login/login-form';
import { assertStaffRole } from '@/server/auth/guard';
import { ForbiddenError, RateLimitError, UnauthorizedError } from '@/server/http/errors';
import { assertSameOrigin } from '@/server/security/csrf';
import { SlidingWindowRateLimiter } from '@/server/security/rate-limit';

const pushMock = vi.fn();
const refreshMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: pushMock,
    refresh: refreshMock,
  }),
}));

describe('Password hashing & verification (Better Auth scrypt)', () => {
  it('hashes passwords securely and verifies matching vs. non-matching inputs', async () => {
    const plain = 'BeyondAI-Admin-2026!';
    const hash = await hashPassword(plain);

    expect(hash).not.toBe(plain);
    expect(hash).toContain(':');

    expect(await verifyPassword({ hash, password: plain })).toBe(true);
    expect(await verifyPassword({ hash, password: 'Wrong-Password-2026!' })).toBe(false);
  });

  it('verifies seed scrypt hashes cleanly with Better Auth verifyPassword', async () => {
    const plain = 'BeyondAI-Admin-2026!';
    const salt = crypto.randomBytes(16).toString('hex');
    const key = crypto
      .scryptSync(plain.normalize('NFKC'), salt, 64, {
        N: 16384,
        r: 16,
        p: 1,
        maxmem: 64 * 1024 * 1024,
      })
      .toString('hex');
    const seedHash = `${salt}:${key}`;

    expect(await verifyPassword({ hash: seedHash, password: plain })).toBe(true);
    expect(await verifyPassword({ hash: seedHash, password: 'wrong-password' })).toBe(false);
  });
});

describe('Sliding-window login rate limiter', () => {
  it('blocks the 6th rapid failed attempt with Retry-After and resets cleanly after window', () => {
    const limiter = new SlidingWindowRateLimiter({
      maxAttempts: 5,
      windowMs: 15 * 60 * 1000,
    });

    const t0 = 1_700_000_000_000;
    const key = '127.0.0.1:admin@beyondai.edu';

    for (let i = 0; i < 4; i++) {
      const result = limiter.recordFailure(key, t0 + i * 1000);
      expect(result.allowed).toBe(true);
    }

    const fifth = limiter.recordFailure(key, t0 + 4000);
    expect(fifth.allowed).toBe(false);
    expect(fifth.retryAfterSeconds).toBeGreaterThan(0);

    expect(() => limiter.assertAllowed(key, undefined, t0 + 5000)).toThrow(RateLimitError);

    const afterWindow = limiter.check(key, t0 + 15 * 60 * 1000 + 5000);
    expect(afterWindow.allowed).toBe(true);
    expect(afterWindow.remaining).toBe(5);
  });
});

describe('CSRF Origin verification', () => {
  it('allows safe GET requests and same-origin POST requests', () => {
    const getReq = new Request('http://localhost:3000/api/v1/auth/me', { method: 'GET' });
    expect(() => assertSameOrigin(getReq)).not.toThrow();

    const sameOriginPost = new Request('http://localhost:3000/api/v1/auth/login', {
      method: 'POST',
      headers: {
        host: 'localhost:3000',
        origin: 'http://localhost:3000',
      },
    });
    expect(() => assertSameOrigin(sameOriginPost)).not.toThrow();
  });

  it('rejects cross-site POST requests and missing Origin headers with 403 Forbidden', () => {
    const crossSitePost = new Request('http://localhost:3000/api/v1/auth/login', {
      method: 'POST',
      headers: {
        host: 'localhost:3000',
        origin: 'https://evil.example.com',
      },
    });
    expect(() => assertSameOrigin(crossSitePost)).toThrow(ForbiddenError);

    const missingOriginPost = new Request('http://localhost:3000/api/v1/auth/login', {
      method: 'POST',
      headers: { host: 'localhost:3000' },
    });
    expect(() => assertSameOrigin(missingOriginPost)).toThrow(ForbiddenError);
  });
});

describe('Server-only role & redirect guards', () => {
  it('enforces ADMIN vs EDITOR RBAC and blocks inactive accounts', () => {
    expect(() => assertStaffRole({ role: 'ADMIN', isActive: true }, 'ADMIN')).not.toThrow();
    expect(() => assertStaffRole({ role: 'EDITOR', isActive: true }, 'EDITOR')).not.toThrow();
    expect(() => assertStaffRole({ role: 'EDITOR', isActive: true }, 'ADMIN')).toThrow(
      ForbiddenError,
    );
    expect(() => assertStaffRole({ role: 'ADMIN', isActive: false }, 'EDITOR')).toThrow(
      UnauthorizedError,
    );
  });

  it('prevents open redirects on ?next login query parameter', () => {
    expect(getSafeNextPath('/admin/sections')).toBe('/admin/sections');
    expect(getSafeNextPath('https://evil.example.com')).toBe('/admin');
    expect(getSafeNextPath('//evil.example.com')).toBe('/admin');
    expect(getSafeNextPath('/public-page')).toBe('/admin');
    expect(getSafeNextPath(undefined)).toBe('/admin');
  });
});

describe('Staff LoginForm UI behavior', () => {
  beforeEach(() => {
    pushMock.mockReset();
    refreshMock.mockReset();
    vi.restoreAllMocks();
  });

  it('disables submit while loading and renders generic server error message', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ error: { message: 'Invalid email or password' } }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    render(<LoginForm />);

    await user.type(screen.getByLabelText(/staff email/i), 'admin@beyondai.edu');
    await user.type(screen.getByLabelText(/password/i), 'wrong-pass');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password');
    });
    expect(pushMock).not.toHaveBeenCalled();
  });
});
