import { campusStatUpdateSchema } from '@/modules/settings/schema';
import { editStatForAdmin, removeStatForAdmin } from '@/modules/settings/service';
import { requireRole } from '@/server/auth/guard';
import { BadRequestError, ValidationError } from '@/server/http/errors';
import { createRequestId, handleRouteError, okJson } from '@/server/http/response';
import { assertSameOrigin } from '@/server/security/csrf';

interface StatRouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: StatRouteContext) {
  const requestId = createRequestId();

  try {
    assertSameOrigin(request);
    const session = await requireRole('ADMIN', request.headers);
    const { id } = await context.params;

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new BadRequestError('Malformed JSON body');
    }

    const parsed = campusStatUpdateSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ValidationError(
        'Invalid campus stat update payload',
        parsed.error.issues.map((issue) => ({
          field: issue.path.join('.') || 'stat',
          message: issue.message,
        })),
      );
    }

    const stat = await editStatForAdmin(id, parsed.data, session.user);
    return okJson({ stat }, { requestId });
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}

export async function DELETE(request: Request, context: StatRouteContext) {
  const requestId = createRequestId();

  try {
    assertSameOrigin(request);
    const session = await requireRole('ADMIN', request.headers);
    const { id } = await context.params;

    await removeStatForAdmin(id, session.user);
    return okJson({ ok: true }, { requestId });
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
