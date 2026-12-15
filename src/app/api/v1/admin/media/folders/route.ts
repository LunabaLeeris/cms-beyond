import { NextRequest } from 'next/server';
import { requireSession } from '@/server/auth/guard';
import { BadRequestError } from '@/server/http/errors';
import { handleRouteError, okJson } from '@/server/http/response';
import { assertSameOrigin } from '@/server/security/csrf';
import { listMediaFolders } from '@/modules/media/dal';
import { createMediaFolder } from '@/modules/media/service';

export async function GET(request: NextRequest) {
  try {
    await requireSession(request.headers);
    const folders = await listMediaFolders();
    return okJson({ folders });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const session = await requireSession(request.headers);
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      throw new BadRequestError('Request body must be valid JSON.');
    }

    const folder = await createMediaFolder(body, session.user);
    return okJson({ folder }, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}
