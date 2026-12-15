import 'server-only';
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

/**
 * Resolves and verifies the active staff session directly against PostgreSQL.
 * Returns null if unauthenticated, expired, revoked, or deactivated.
 */
export async function getCurrentSession(requestHeaders?: Headers): Promise<StaffSession | null> {
  const resolvedHeaders = requestHeaders ?? (await headers());
  const result = await auth.api.getSession({
    headers: resolvedHeaders,
  });

  if (!result?.session || !result.user?.id) {
    return null;
  }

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

  if (!dbUser || !dbUser.isActive) {
    return null;
  }

  return {
    sessionId: result.session.id,
    expiresAt: new Date(result.session.expiresAt),
    user: dbUser,
  };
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
