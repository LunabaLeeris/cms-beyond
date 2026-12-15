import { RateLimitError } from '@/server/http/errors';

export interface RateLimitConfig {
  maxAttempts: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * In-memory sliding-window rate limiter.
 * Tracks timestamps per key and prunes expired entries automatically.
 */
export class SlidingWindowRateLimiter {
  private readonly store = new Map<string, number[]>();
  private readonly maxAttempts: number;
  private readonly windowMs: number;

  constructor(config: RateLimitConfig) {
    this.maxAttempts = config.maxAttempts;
    this.windowMs = config.windowMs;
  }

  private prune(key: string, now: number): number[] {
    const cutoff = now - this.windowMs;
    const timestamps = this.store.get(key) ?? [];
    const active = timestamps.filter((t) => t > cutoff);
    if (active.length === 0) {
      this.store.delete(key);
    } else {
      this.store.set(key, active);
    }
    return active;
  }

  public check(key: string, now: number = Date.now()): RateLimitResult {
    const active = this.prune(key, now);
    if (active.length >= this.maxAttempts) {
      const oldest = active[0] ?? now;
      const retryAfterMs = Math.max(1000, oldest + this.windowMs - now);
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
      };
    }

    return {
      allowed: true,
      remaining: Math.max(0, this.maxAttempts - active.length),
      retryAfterSeconds: 0,
    };
  }

  public consume(key: string, now: number = Date.now()): RateLimitResult {
    const status = this.check(key, now);
    if (!status.allowed) {
      return status;
    }

    const active = this.store.get(key) ?? [];
    active.push(now);
    this.store.set(key, active);

    return {
      allowed: true,
      remaining: Math.max(0, this.maxAttempts - active.length),
      retryAfterSeconds: 0,
    };
  }

  public assertAllowed(key: string, message?: string, now: number = Date.now()): void {
    const status = this.check(key, now);
    if (!status.allowed) {
      throw new RateLimitError(
        message ?? 'Too many attempts. Please wait before trying again.',
        status.retryAfterSeconds,
      );
    }
  }

  public recordFailure(key: string, now: number = Date.now()): RateLimitResult {
    const active = this.prune(key, now);
    active.push(now);
    this.store.set(key, active);

    if (active.length >= this.maxAttempts) {
      const oldest = active[0] ?? now;
      const retryAfterMs = Math.max(1000, oldest + this.windowMs - now);
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
      };
    }

    return {
      allowed: true,
      remaining: Math.max(0, this.maxAttempts - active.length),
      retryAfterSeconds: 0,
    };
  }

  public reset(key: string): void {
    this.store.delete(key);
  }

  public clearAll(): void {
    this.store.clear();
  }
}

export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return '127.0.0.1';
}

// 5 failed login attempts per 15 minutes per IP + email pair
export const loginRateLimiter = new SlidingWindowRateLimiter({
  maxAttempts: 5,
  windowMs: 15 * 60 * 1000,
});

// 20 media uploads per 15 minutes per staff user + IP pair
export const uploadRateLimiter = new SlidingWindowRateLimiter({
  maxAttempts: 20,
  windowMs: 15 * 60 * 1000,
});

// 60 public privacy-first analytics beacons per minute per ephemeral IP (IP never persisted)
export const analyticsRateLimiter = new SlidingWindowRateLimiter({
  maxAttempts: 60,
  windowMs: 60 * 1000,
});

// 5 public parent/campus contact inquiries per 15 minutes per ephemeral IP (IP never persisted)
export const contactRateLimiter = new SlidingWindowRateLimiter({
  maxAttempts: 5,
  windowMs: 15 * 60 * 1000,
});
