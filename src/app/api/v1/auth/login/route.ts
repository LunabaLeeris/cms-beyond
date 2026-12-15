import { writeAuditLog } from '@/modules/audit/service';
import { auth } from '@/server/auth/auth';
import { loginInputSchema } from '@/server/auth/schema';
import { prisma } from '@/server/db/prisma';
import {
  BadRequestError,
  RateLimitError,
  UnauthorizedError,
  ValidationError,
} from '@/server/http/errors';
import { createRequestId, handleRouteError, okJson } from '@/server/http/response';
import { assertSameOrigin } from '@/server/security/csrf';
import { extractClientIp, loginRateLimiter } from '@/server/security/rate-limit';

const GENERIC_LOGIN_ERROR = 'Invalid email or password';

function appendSetCookies(source: Headers, target: Headers): void {
  const getSetCookie = (source as Headers & { getSetCookie?: () => string[] }).getSetCookie;
  if (typeof getSetCookie === 'function') {
    for (const cookie of getSetCookie.call(source)) {
      target.append('set-cookie', cookie);
    }
    return;
  }

  const single = source.get('set-cookie');
  if (single) {
    target.append('set-cookie', single);
  }
}

export async function POST(request: Request) {
  const requestId = createRequestId();

  try {
    assertSameOrigin(request);

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new BadRequestError('Malformed JSON body');
    }

    const parsed = loginInputSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ValidationError(
        'Please enter a valid email and password',
        parsed.error.issues.map((issue) => ({
          field: issue.path.join('.') || 'body',
          message: issue.message,
        })),
      );
    }

    const { email, password } = parsed.data;
    const clientIp = extractClientIp(request.headers);
    const rateLimitKey = `${clientIp}:${email}`;

    const rateStatus = loginRateLimiter.check(rateLimitKey);
    if (!rateStatus.allowed) {
      await writeAuditLog({
        actorEmail: email,
        action: 'LOGIN_RATE_LIMITED',
        entityType: 'Session',
        summary: `Login throttled after repeated failed attempts for ${email}`,
      });
      throw new RateLimitError(
        'Too many sign-in attempts. Please wait 15 minutes and try again.',
        rateStatus.retryAfterSeconds,
      );
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
      },
    });

    if (existingUser && !existingUser.isActive) {
      loginRateLimiter.recordFailure(rateLimitKey);
      await writeAuditLog({
        actorId: existingUser.id,
        actorEmail: existingUser.email,
        actorRole: existingUser.role,
        action: 'LOGIN_FAILED',
        entityType: 'Session',
        summary: `Sign-in blocked for inactive account ${existingUser.email}`,
      });
      throw new UnauthorizedError(GENERIC_LOGIN_ERROR);
    }

    const authResponse = await auth.api.signInEmail({
      body: { email, password },
      headers: request.headers,
      asResponse: true,
    });

    if (!authResponse.ok) {
      const failure = loginRateLimiter.recordFailure(rateLimitKey);
      await writeAuditLog({
        actorId: existingUser?.id ?? null,
        actorEmail: email,
        actorRole: existingUser?.role ?? null,
        action: 'LOGIN_FAILED',
        entityType: 'Session',
        summary: `Failed sign-in attempt for ${email}`,
      });

      if (!failure.allowed) {
        throw new RateLimitError(
          'Too many sign-in attempts. Please wait 15 minutes and try again.',
          failure.retryAfterSeconds,
        );
      }

      throw new UnauthorizedError(GENERIC_LOGIN_ERROR);
    }

    loginRateLimiter.reset(rateLimitKey);

    if (existingUser) {
      await prisma.user.update({
        where: { id: existingUser.id },
        data: { lastLoginAt: new Date() },
      });

      await writeAuditLog({
        actorId: existingUser.id,
        actorEmail: existingUser.email,
        actorRole: existingUser.role,
        action: 'LOGIN_SUCCESS',
        entityType: 'Session',
        entityId: existingUser.id,
        summary: `Staff user ${existingUser.email} signed in`,
      });
    }

    const response = okJson(
      {
        user: existingUser
          ? {
              id: existingUser.id,
              name: existingUser.name,
              email: existingUser.email,
              role: existingUser.role,
              isActive: existingUser.isActive,
            }
          : null,
      },
      { requestId },
    );

    appendSetCookies(authResponse.headers, response.headers);
    return response;
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
