import { siteSettingsUpdateSchema } from '@/modules/settings/schema';
import { getSettingsBundleForAdmin, saveSettingsForAdmin } from '@/modules/settings/service';
import { requireRole } from '@/server/auth/guard';
import { BadRequestError, ValidationError } from '@/server/http/errors';
import { createRequestId, handleRouteError, okJson } from '@/server/http/response';
import { assertSameOrigin } from '@/server/security/csrf';

export async function GET(request: Request) {
  const requestId = createRequestId();

  try {
    const session = await requireRole('ADMIN', request.headers);
    const { settings } = await getSettingsBundleForAdmin(session.user);
    return okJson({ settings }, { requestId });
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}

export async function PATCH(request: Request) {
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

    const parsed = siteSettingsUpdateSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ValidationError(
        'Please fix the highlighted site settings fields',
        parsed.error.issues.map((issue) => ({
          field: issue.path.join('.') || 'settings',
          message: issue.message,
        })),
      );
    }

    const settings = await saveSettingsForAdmin(parsed.data, session.user);
    return okJson({ settings }, { requestId });
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
