import { createRequestId, okJson } from '@/server/http/response';

export async function GET() {
  const requestId = createRequestId();
  return okJson(
    {
      status: 'ok' as const,
      service: 'beyond-ai-university-cms',
      version: '0.1.0',
      timestamp: new Date().toISOString(),
      requestId,
    },
    { requestId },
  );
}
