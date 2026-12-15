import { programCreateSchema } from '@/modules/programs/schema';
import { createProgramForAdmin, getProgramsForAdmin } from '@/modules/programs/service';
import { requireSession } from '@/server/auth/guard';
import { BadRequestError, ValidationError } from '@/server/http/errors';
import { createRequestId, handleRouteError, okJson } from '@/server/http/response';
import { assertSameOrigin } from '@/server/security/csrf';

export async function GET(request: Request) {
  const requestId = createRequestId();
  try {
    await requireSession(request.headers);
    const programs = await getProgramsForAdmin();
    return okJson({ programs }, { requestId });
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

    const parsed = programCreateSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ValidationError(
        'Please fix the highlighted program fields',
        parsed.error.issues.map((issue) => ({
          field: issue.path.join('.') || 'program',
          message: issue.message,
        })),
      );
    }

    const program = await createProgramForAdmin(parsed.data, session.user);
    return okJson({ program }, { status: 201, requestId });
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
