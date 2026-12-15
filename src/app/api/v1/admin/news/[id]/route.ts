import { newsUpdateSchema } from '@/modules/news/schema';
import {
  deleteNewsForAdmin,
  getNewsItemForAdmin,
  updateNewsForAdmin,
} from '@/modules/news/service';
import { requireSession } from '@/server/auth/guard';
import { BadRequestError, ValidationError } from '@/server/http/errors';
import { createRequestId, handleRouteError, okJson } from '@/server/http/response';
import { assertSameOrigin } from '@/server/security/csrf';

interface NewsRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, context: NewsRouteContext) {
  const requestId = createRequestId();
  try {
    await requireSession(request.headers);
    const { id } = await context.params;
    const item = await getNewsItemForAdmin(id);
    return okJson({ item }, { requestId });
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}

export async function PATCH(request: Request, context: NewsRouteContext) {
  const requestId = createRequestId();
  try {
    assertSameOrigin(request);
    const session = await requireSession(request.headers);
    const { id } = await context.params;

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new BadRequestError('Malformed JSON body');
    }

    const parsed = newsUpdateSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ValidationError(
        'Please fix the highlighted post fields',
        parsed.error.issues.map((issue) => ({
          field: issue.path.join('.') || 'news',
          message: issue.message,
        })),
      );
    }

    const item = await updateNewsForAdmin(id, parsed.data, session.user);
    return okJson({ item }, { requestId });
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}

export async function DELETE(request: Request, context: NewsRouteContext) {
  const requestId = createRequestId();
  try {
    assertSameOrigin(request);
    const session = await requireSession(request.headers);
    const { id } = await context.params;

    await deleteNewsForAdmin(id, session.user);
    return okJson({ ok: true }, { requestId });
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
