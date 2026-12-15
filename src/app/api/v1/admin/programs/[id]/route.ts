import { programUpdateSchema } from '@/modules/programs/schema';
import {
  deleteProgramForAdmin,
  getProgramForAdmin,
  updateProgramForAdmin,
} from '@/modules/programs/service';
import { requireSession } from '@/server/auth/guard';
import { BadRequestError, ValidationError } from '@/server/http/errors';
import { createRequestId, handleRouteError, okJson } from '@/server/http/response';
import { assertSameOrigin } from '@/server/security/csrf';

interface ProgramRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, context: ProgramRouteContext) {
  const requestId = createRequestId();
  try {
    await requireSession(request.headers);
    const { id } = await context.params;
    const program = await getProgramForAdmin(id);
    return okJson({ program }, { requestId });
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}

export async function PATCH(request: Request, context: ProgramRouteContext) {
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

    const parsed = programUpdateSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ValidationError(
        'Please fix the highlighted program fields',
        parsed.error.issues.map((issue) => ({
          field: issue.path.join('.') || 'program',
          message: issue.message,
        })),
      );
    }

    const program = await updateProgramForAdmin(id, parsed.data, session.user);
    return okJson({ program }, { requestId });
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}

export async function DELETE(request: Request, context: ProgramRouteContext) {
  const requestId = createRequestId();
  try {
    assertSameOrigin(request);
    const session = await requireSession(request.headers);
    const { id } = await context.params;

    await deleteProgramForAdmin(id, session.user);
    return okJson({ ok: true }, { requestId });
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
