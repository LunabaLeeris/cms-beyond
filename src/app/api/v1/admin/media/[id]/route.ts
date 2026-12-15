import { NextRequest } from 'next/server';
import { requireSession } from '@/server/auth/guard';
import { BadRequestError } from '@/server/http/errors';
import { handleRouteError, okJson } from '@/server/http/response';
import { assertSameOrigin } from '@/server/security/csrf';
import { deleteMediaAsset, updateMediaAsset } from '@/modules/media/service';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const session = await requireSession(request.headers);
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      throw new BadRequestError('Request body must be valid JSON.');
    }

    const asset = await updateMediaAsset(id, body, session.user);
    return okJson({ asset });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const session = await requireSession(request.headers);
    const { id } = await context.params;

    await deleteMediaAsset(id, session.user);
    return okJson({ deleted: true, id });
  } catch (err) {
    return handleRouteError(err);
  }
}
