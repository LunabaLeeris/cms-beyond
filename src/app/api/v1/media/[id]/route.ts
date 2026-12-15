import { NextRequest, NextResponse } from 'next/server';
import { NotFoundError } from '@/server/http/errors';
import { handleRouteError } from '@/server/http/response';
import { getMediaAssetForServing } from '@/modules/media/dal';
import { readUploadedImage } from '@/modules/media/storage';

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * Serves verified raster uploads from outside public/ with strict
 * Content-Type, X-Content-Type-Options: nosniff, and ETag revalidation
 * so deleted assets immediately return 404 instead of serving stale cache.
 */
export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const asset = await getMediaAssetForServing(id);
    if (!asset) {
      throw new NotFoundError('Media asset not found.');
    }

    const etag = `"${asset.storageKey}"`;
    if (request.headers.get('if-none-match') === etag) {
      return new NextResponse(null, {
        status: 304,
        headers: {
          ETag: etag,
          'Cache-Control': 'public, no-cache',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }

    const buffer = await readUploadedImage(asset.storageKey);
    if (!buffer) {
      throw new NotFoundError('Media file not found on storage.');
    }

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': asset.mimeType,
        'Content-Length': String(buffer.byteLength),
        'Content-Disposition': 'inline',
        'X-Content-Type-Options': 'nosniff',
        ETag: etag,
        'Cache-Control': 'public, no-cache',
      },
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
