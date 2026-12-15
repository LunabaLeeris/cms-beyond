import { NextRequest } from 'next/server';
import { requireSession } from '@/server/auth/guard';
import { BadRequestError, RateLimitError, ValidationError } from '@/server/http/errors';
import { handleRouteError, okJson } from '@/server/http/response';
import { assertSameOrigin } from '@/server/security/csrf';
import { extractClientIp, uploadRateLimiter } from '@/server/security/rate-limit';
import { listMediaLibrary } from '@/modules/media/dal';
import { createExternalMediaAsset, uploadMediaAsset } from '@/modules/media/service';

export async function GET(request: NextRequest) {
  try {
    await requireSession(request.headers);
    const { searchParams } = new URL(request.url);
    const folderId = searchParams.get('folderId');
    const search = searchParams.get('search');

    const snapshot = await listMediaLibrary({ folderId, search });
    return okJson(snapshot);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const session = await requireSession(request.headers);
    const contentType = request.headers.get('content-type')?.toLowerCase() ?? '';

    if (contentType.includes('multipart/form-data')) {
      const ip = extractClientIp(request.headers);
      const rateKey = `${session.user.id}:${ip}`;
      const limit = uploadRateLimiter.consume(rateKey);
      if (!limit.allowed) {
        throw new RateLimitError(
          'Upload rate limit reached (20 uploads per 15 minutes). Please wait before uploading more images.',
          limit.retryAfterSeconds,
        );
      }

      const formData = await request.formData();
      const fileEntry = formData.get('file');
      if (!(fileEntry instanceof File)) {
        throw new ValidationError('An image file is required', [
          { field: 'file', message: 'Select a JPEG, PNG, WebP, or AVIF image to upload' },
        ]);
      }

      const rawAltText = formData.get('altText');
      const altText = typeof rawAltText === 'string' ? rawAltText : '';
      const rawFolderId = formData.get('folderId');
      const folderId =
        typeof rawFolderId === 'string' && rawFolderId.trim().length > 0
          ? rawFolderId.trim()
          : null;

      const bytes = new Uint8Array(await fileEntry.arrayBuffer());
      const asset = await uploadMediaAsset(
        {
          bytes,
          originalFilename: fileEntry.name,
          altText,
          folderId,
        },
        session.user,
      );

      return okJson({ asset }, { status: 201 });
    }

    if (contentType.includes('application/json')) {
      const body = await request.json().catch(() => null);
      if (!body || typeof body !== 'object') {
        throw new BadRequestError('Request body must be valid JSON.');
      }
      const asset = await createExternalMediaAsset(body, session.user);
      return okJson({ asset }, { status: 201 });
    }

    throw new BadRequestError('Unsupported Content-Type. Use multipart/form-data or application/json.');
  } catch (err) {
    return handleRouteError(err);
  }
}
