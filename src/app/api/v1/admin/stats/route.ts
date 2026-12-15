import { campusStatCreateSchema, campusStatsBatchSchema } from '@/modules/settings/schema';
import {
  addStatForAdmin,
  getStatsForAdmin,
  saveStatsBatchForAdmin,
} from '@/modules/settings/service';
import { requireRole } from '@/server/auth/guard';
import { BadRequestError, ValidationError } from '@/server/http/errors';
import { createRequestId, handleRouteError, okJson } from '@/server/http/response';
import { assertSameOrigin } from '@/server/security/csrf';

export async function GET(request: Request) {
  const requestId = createRequestId();

  try {
    const session = await requireRole('ADMIN', request.headers);
    const stats = await getStatsForAdmin(session.user);
    return okJson({ stats }, { requestId });
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}

export async function POST(request: Request) {
  const requestId = createRequestId();

  try {
    assertSameOrigin(request);
    const session = await requireRole('ADMIN', request.headers);

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new BadRequestError('Malformed JSON body');
    }

    const parsed = campusStatCreateSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ValidationError(
        'Invalid campus stat payload',
        parsed.error.issues.map((issue) => ({
          field: issue.path.join('.') || 'stat',
          message: issue.message,
        })),
      );
    }

    const stat = await addStatForAdmin(parsed.data, session.user);
    return okJson({ stat }, { status: 201, requestId });
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}

export async function PUT(request: Request) {
  const requestId = createRequestId();

  try {
    assertSameOrigin(request);
    const session = await requireRole('ADMIN', request.headers);

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new BadRequestError('Malformed JSON body');
    }

    const parsed = campusStatsBatchSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ValidationError(
        'Please fix the highlighted campus stat fields',
        parsed.error.issues.map((issue) => ({
          field: issue.path.join('.') || 'stats',
          message: issue.message,
        })),
      );
    }

    const stats = await saveStatsBatchForAdmin(parsed.data, session.user);
    return okJson({ stats }, { requestId });
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
