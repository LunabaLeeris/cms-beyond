import { getPublishedLandingData } from '@/modules/public/dal';
import { createRequestId, handleRouteError, okJson } from '@/server/http/response';

export async function GET() {
  const requestId = createRequestId();
  try {
    const data = await getPublishedLandingData();
    return okJson(data, { requestId });
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}
