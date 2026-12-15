import { requireSession } from '@/server/auth/guard';
import { createRequestId, handleRouteError, okJson } from '@/server/http/response';

export async function GET(request: Request) {
  const requestId = createRequestId();

  try {
    const session = await requireSession(request.headers);
    return okJson(
      {
        user: session.user,
        expiresAt: session.expiresAt.toISOString(),
      },
      { requestId },
    );
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
