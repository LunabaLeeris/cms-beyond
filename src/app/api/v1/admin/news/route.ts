import { newsCreateSchema } from '@/modules/news/schema';
import { createNewsForAdmin, getNewsForAdmin } from '@/modules/news/service';
import { requireSession } from '@/server/auth/guard';
import { BadRequestError, ValidationError } from '@/server/http/errors';
import { createRequestId, handleRouteError, okJson } from '@/server/http/response';
import { assertSameOrigin } from '@/server/security/csrf';

export async function GET(request: Request) {
  const requestId = createRequestId();
  try {
    await requireSession(request.headers);
    const news = await getNewsForAdmin();
    return okJson({ news }, { requestId });
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    assertSameOrigin(request);
    const session = await requireSession(request.headers);

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new BadRequestError('Malformed JSON body');
    }

    const parsed = newsCreateSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ValidationError(
        'Please fix the highlighted post fields',
        parsed.error.issues.map((issue) => ({
          field: issue.path.join('.') || 'news',
          message: issue.message,
        })),
      );
    }

    const item = await createNewsForAdmin(parsed.data, session.user);
    return okJson({ item }, { status: 201, requestId });
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
