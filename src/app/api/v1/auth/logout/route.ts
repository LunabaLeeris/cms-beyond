import { writeAuditLog } from '@/modules/audit/service';
import { auth } from '@/server/auth/auth';
import { getCurrentSession } from '@/server/auth/guard';
import { createRequestId, handleRouteError, okJson } from '@/server/http/response';
import { assertSameOrigin } from '@/server/security/csrf';

function appendSetCookies(source: Headers, target: Headers): void {
  const getSetCookie = (source as Headers & { getSetCookie?: () => string[] }).getSetCookie;
  if (typeof getSetCookie === 'function') {
    for (const cookie of getSetCookie.call(source)) {
      target.append('set-cookie', cookie);
    }
    return;
  }

  const single = source.get('set-cookie');
  if (single) {
    target.append('set-cookie', single);
  }
}

export async function POST(request: Request) {
  const requestId = createRequestId();

  try {
    assertSameOrigin(request);

    const session = await getCurrentSession(request.headers);

    const authResponse = await auth.api.signOut({
      headers: request.headers,
      asResponse: true,
    });

    if (session) {
      await writeAuditLog({
        actorId: session.user.id,
        actorEmail: session.user.email,
        actorRole: session.user.role,
        action: 'LOGOUT',
        entityType: 'Session',
        entityId: session.sessionId,
        summary: `Staff user ${session.user.email} signed out`,
      });
    }

    const response = okJson({ ok: true }, { requestId });
    appendSetCookies(authResponse.headers, response.headers);
    return response;
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
