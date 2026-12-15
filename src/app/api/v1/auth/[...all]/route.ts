import { toNextJsHandler } from 'better-auth/next-js';
import { auth } from '@/server/auth/auth';
import { createRequestId, handleRouteError } from '@/server/http/response';
import { assertSameOrigin } from '@/server/security/csrf';

const handler = toNextJsHandler(auth);

export const GET = handler.GET;

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    assertSameOrigin(request);
    return await handler.POST(request);
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
