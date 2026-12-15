import { Role } from '@prisma/client';
import { NextRequest } from 'next/server';
import { requireRole } from '@/server/auth/guard';
import { BadRequestError } from '@/server/http/errors';
import { handleRouteError, okJson } from '@/server/http/response';
import { assertSameOrigin } from '@/server/security/csrf';
import { createStaffUser, getStaffDirectoryForAdmin } from '@/modules/users/service';

export async function GET(request: NextRequest) {
  try {
    const session = await requireRole(Role.ADMIN, request.headers);
    const snapshot = await getStaffDirectoryForAdmin(session.user);
    return okJson(snapshot);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const session = await requireRole(Role.ADMIN, request.headers);
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      throw new BadRequestError('Request body must be valid JSON.');
    }

    const user = await createStaffUser(body, session.user);
    return okJson({ user }, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}
