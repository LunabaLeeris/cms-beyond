import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { AppError, RateLimitError, type ErrorEnvelope } from './errors';

export function createRequestId(): string {
  return `req_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
}

export function okJson<T>(
  data: T,
  options?: { status?: number; requestId?: string; headers?: Record<string, string> },
): NextResponse<T> {
  const requestId = options?.requestId ?? createRequestId();
  return NextResponse.json(data, {
    status: options?.status ?? 200,
    headers: {
      'X-Request-Id': requestId,
      'Cache-Control': 'no-store',
      ...options?.headers,
    },
  });
}

/**
 * Standardized non-leaking JSON error handler.
 * Known AppErrors return safe messages & field details; unexpected errors never leak stack traces or DB internals.
 */
export function handleRouteError(
  err: unknown,
  requestId: string = createRequestId(),
): NextResponse<ErrorEnvelope> {
  const timestamp = new Date().toISOString();

  if (err instanceof AppError) {
    const body: ErrorEnvelope = {
      error: {
        code: err.code,
        message: err.message,
        ...(err.details && err.details.length > 0 ? { details: err.details } : {}),
        requestId,
        timestamp,
      },
    };

    const headers: Record<string, string> = {
      'X-Request-Id': requestId,
      'Cache-Control': 'no-store',
    };

    if (err instanceof RateLimitError) {
      headers['Retry-After'] = String(err.retryAfterSeconds);
    }

    return NextResponse.json(body, { status: err.status, headers });
  }

  // Log server-side with requestId correlation without exposing internals to client
  if (process.env.NODE_ENV !== 'test') {
    console.error(`[${requestId}] Unhandled route error:`, err);
  }

  const body: ErrorEnvelope = {
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred.',
      requestId,
      timestamp,
    },
  };

  return NextResponse.json(body, {
    status: 500,
    headers: {
      'X-Request-Id': requestId,
      'Cache-Control': 'no-store',
    },
  });
}
