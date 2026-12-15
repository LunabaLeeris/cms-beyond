import 'server-only';
import { cache } from 'react';
import type { Role } from '@prisma/client';
import { headers } from 'next/headers';
import { prisma } from '@/server/db/prisma';
import { ForbiddenError, UnauthorizedError } from '@/server/http/errors';
import { auth } from './auth';

export interface StaffSessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
}

export interface StaffSession {
  sessionId: string;
  expiresAt: Date;
  user: StaffSessionUser;
}

/**
 * Pure role authorization check reused across DAL guards and unit tests.
 */
export function assertStaffRole(
  user: Pick<StaffSessionUser, 'role' | 'isActive'>,
  requiredRole: Role,
): void {
  if (!user.isActive) {
    throw new UnauthorizedError('Account is inactive');
  }

  if (requiredRole === 'ADMIN' && user.role !== 'ADMIN') {
    throw new ForbiddenError('Administrator privileges are required for this action');
  }
}

async function resolveSessionFromHeaders(resolvedHeaders: Headers): Promise<StaffSession | null> {
  const result = await auth.api.getSession({
    headers: resolvedHeaders,
  });

  if (!result?.session || !result.user?.id) {
    return null;
  }

  // Better Auth already joins the live User record with role & isActive from PostgreSQL.
  // Fall back to a direct lookup only if either custom field is absent.
  const sessionUser = result.user as {
    id: string;
    name: string;
    email: string;
    role?: string;
    isActive?: boolean;
  };

  let staffUser: StaffSessionUser | null = null;
  if (
    (sessionUser.role === 'ADMIN' || sessionUser.role === 'EDITOR') &&
    typeof sessionUser.isActive === 'boolean'
  ) {
    staffUser = {
      id: sessionUser.id,
      name: sessionUser.name,
      email: sessionUser.email,
      role: sessionUser.role as Role,
      isActive: sessionUser.isActive,
    };
  } else {
    const dbUser = await prisma.user.findUnique({
      where: { id: result.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
      },
    });
    staffUser = dbUser;
  }

  if (!staffUser || !staffUser.isActive) {
    return null;
  }

  return {
    sessionId: result.session.id,
    expiresAt: new Date(result.session.expiresAt),
    user: staffUser,
  };
}

// Deduplicates repeated getCurrentSession() calls across layout.tsx and page.tsx within a single request.
const getCachedRequestSession = cache(async (): Promise<StaffSession | null> => {
  const resolvedHeaders = await headers();
  return resolveSessionFromHeaders(resolvedHeaders);
});

/**
 * Resolves and verifies the active staff session directly against PostgreSQL.
 * Returns null if unauthenticated, expired, revoked, or deactivated.
 */
export async function getCurrentSession(requestHeaders?: Headers): Promise<StaffSession | null> {
  if (!requestHeaders) {
    return getCachedRequestSession();
  }
  return resolveSessionFromHeaders(requestHeaders);
}

/**
 * Server-only DAL guard requiring any active authenticated staff user.
 */
export async function requireSession(requestHeaders?: Headers): Promise<StaffSession> {
  const session = await getCurrentSession(requestHeaders);
  if (!session) {
    throw new UnauthorizedError('Authentication required');
  }
  return session;
}

/**
 * Server-only DAL guard requiring an authenticated staff user with at least the requested role.
 */
export async function requireRole(
  role: Role,
  requestHeaders?: Headers,
): Promise<StaffSession> {
  const session = await requireSession(requestHeaders);
  assertStaffRole(session.user, role);
  return session;
}
