import { Role } from '@prisma/client';
import { NextRequest } from 'next/server';
import { requireRole } from '@/server/auth/guard';
import { BadRequestError } from '@/server/http/errors';
import { handleRouteError, okJson } from '@/server/http/response';
import { assertSameOrigin } from '@/server/security/csrf';
import { updateStaffUser } from '@/modules/users/service';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const session = await requireRole(Role.ADMIN, request.headers);
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      throw new BadRequestError('Request body must be valid JSON.');
    }

    const user = await updateStaffUser(id, body, session.user);
    return okJson({ user });
  } catch (err) {
    return handleRouteError(err);
  }
}
