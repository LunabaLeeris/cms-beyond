import { MAX_IMAGE_UPLOAD_BYTES, type AllowedImageMimeType } from '@/modules/media/schema';

export type AllowedImageExtension = '.jpg' | '.png' | '.webp' | '.avif';

export interface DetectedRasterImage {
  mimeType: AllowedImageMimeType;
  extension: AllowedImageExtension;
}

export type RasterInspectionResult =
  | {
      ok: true;
      detected: DetectedRasterImage;
      sizeBytes: number;
    }
  | {
      ok: false;
      code: 'VALIDATION_ERROR' | 'PAYLOAD_TOO_LARGE';
      message: string;
    };

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] as const;

function matchesPng(bytes: Uint8Array): boolean {
  if (bytes.byteLength < PNG_SIGNATURE.length) return false;
  for (let i = 0; i < PNG_SIGNATURE.length; i += 1) {
    if (bytes[i] !== PNG_SIGNATURE[i]) return false;
  }
  return true;
}

function matchesJpeg(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 4) return false;
  return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

function matchesWebp(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 12) return false;
  // "RIFF" at bytes 0..3 and "WEBP" at bytes 8..11
  return (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  );
}

function readAscii4(bytes: Uint8Array, offset: number): string {
  return String.fromCharCode(
    bytes[offset] ?? 0,
    bytes[offset + 1] ?? 0,
    bytes[offset + 2] ?? 0,
    bytes[offset + 3] ?? 0,
  );
}

function matchesAvif(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 12) return false;
  // ISO BMFF "ftyp" box at bytes 4..7
  if (readAscii4(bytes, 4) !== 'ftyp') return false;

  const boxSize =
    ((bytes[0] ?? 0) << 24) |
    ((bytes[1] ?? 0) << 16) |
    ((bytes[2] ?? 0) << 8) |
    (bytes[3] ?? 0);
  const scanEnd = Math.min(bytes.byteLength, boxSize >= 12 ? boxSize : 64, 64);

  // Check major brand at bytes 8..11
  const majorBrand = readAscii4(bytes, 8);
  if (majorBrand === 'avif' || majorBrand === 'avis') {
    return true;
  }

  // Check compatible brands starting at byte 16 in 4-byte steps (e.g. mif1 + avif)
  for (let offset = 16; offset + 4 <= scanEnd; offset += 4) {
    const brand = readAscii4(bytes, offset);
    if (brand === 'avif' || brand === 'avis') {
      return true;
    }
  }

  return false;
}

function looksLikeMarkupOrScript(bytes: Uint8Array): boolean {
  const sample = Buffer.from(bytes.subarray(0, Math.min(bytes.byteLength, 512)))
    .toString('utf8')
    .trimStart()
    .toLowerCase();

  return (
    sample.startsWith('<svg') ||
    sample.startsWith('<?xml') ||
    sample.startsWith('<!doctype') ||
    sample.startsWith('<html') ||
    sample.startsWith('<script') ||
    sample.includes('<svg') ||
    sample.includes('<script')
  );
}

/**
 * Inspects raw binary header bytes to identify verified JPEG, PNG, WebP, or AVIF images.
 * Ignores client-supplied MIME headers and file extensions completely.
 */
export function detectRasterMagicBytes(bytes: Uint8Array): DetectedRasterImage | null {
  if (matchesPng(bytes)) {
    return { mimeType: 'image/png', extension: '.png' };
  }
  if (matchesJpeg(bytes)) {
    return { mimeType: 'image/jpeg', extension: '.jpg' };
  }
  if (matchesWebp(bytes)) {
    return { mimeType: 'image/webp', extension: '.webp' };
  }
  if (matchesAvif(bytes)) {
    return { mimeType: 'image/avif', extension: '.avif' };
  }
  return null;
}

/**
 * Validates file size and binary magic bytes for uploaded raster images.
 * Rejects empty buffers, files exceeding maxBytes, SVG/XML/HTML payloads (even if renamed),
 * and any unrecognized binary format.
 */
export function inspectRasterUpload(
  bytes: Uint8Array,
  options?: { maxBytes?: number },
): RasterInspectionResult {
  const maxBytes = options?.maxBytes ?? MAX_IMAGE_UPLOAD_BYTES;

  if (bytes.byteLength === 0) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: 'Uploaded file is empty.',
    };
  }

  if (bytes.byteLength > maxBytes) {
    return {
      ok: false,
      code: 'PAYLOAD_TOO_LARGE',
      message: `Image exceeds the ${Math.round(maxBytes / (1024 * 1024))} MB maximum file size.`,
    };
  }

  const detected = detectRasterMagicBytes(bytes);
  if (!detected) {
    if (looksLikeMarkupOrScript(bytes)) {
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        message:
          'SVG and scriptable markup files are blocked. Upload a verified JPEG, PNG, WebP, or AVIF image.',
      };
    }

    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message:
        'Unsupported or invalid image signature. Only verified JPEG, PNG, WebP, and AVIF images are allowed.',
    };
  }

  return {
    ok: true,
    detected,
    sizeBytes: bytes.byteLength,
  };
}

/**
 * Produces a safe display filename for metadata storage only.
 * Strips directory segments, traversal sequences, and control/special characters.
 * Disk storage always uses a random UUID independent of this value.
 */
export function sanitizeOriginalFilename(
  rawName: string | undefined | null,
  verifiedExtension: AllowedImageExtension,
): string {
  const raw = (rawName ?? '').trim();
  const base = raw.split(/[\\/]/).pop() ?? '';
  const withoutExtension = base.replace(/\.[^.]+$/, '');
  const cleanedStem = withoutExtension
    .replace(/\.\.+/g, '-')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^[-._]+|[-._]+$/g, '')
    .slice(0, 80);

  const safeStem = cleanedStem || 'campus-image';
  return `${safeStem}${verifiedExtension}`.slice(0, 120);
}
