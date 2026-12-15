import { landingSectionsUpdateSchema } from '@/modules/sections/schema';
import { getSectionsForAdmin, saveLandingSections } from '@/modules/sections/service';
import { requireSession } from '@/server/auth/guard';
import { BadRequestError, ValidationError } from '@/server/http/errors';
import { createRequestId, handleRouteError, okJson } from '@/server/http/response';
import { assertSameOrigin } from '@/server/security/csrf';

export async function GET(request: Request) {
  const requestId = createRequestId();

  try {
    await requireSession(request.headers);
    const sections = await getSectionsForAdmin();
    return okJson({ sections }, { requestId });
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}

export async function PATCH(request: Request) {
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

    const parsed = landingSectionsUpdateSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ValidationError(
        'Invalid landing sections payload',
        parsed.error.issues.map((issue) => ({
          field: issue.path.join('.') || 'sections',
          message: issue.message,
        })),
      );
    }

    const sections = await saveLandingSections(parsed.data, session.user);
    return okJson({ sections }, { requestId });
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
