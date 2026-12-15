import { describe, expect, it } from 'vitest';
import {
  detectRasterMagicBytes,
  inspectRasterUpload,
  sanitizeOriginalFilename,
} from '@/server/security/magic-bytes';
import { resolveSafeStoragePath } from '@/modules/media/storage';
import { SlidingWindowRateLimiter } from '@/server/security/rate-limit';
import { MAX_IMAGE_UPLOAD_BYTES } from '@/modules/media/schema';

const VALID_PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
const VALID_JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);
const VALID_WEBP = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20,
]);
// ISO BMFF ftyp box with major brand "avif"
const VALID_AVIF = new Uint8Array([
  0x00, 0x00, 0x00, 0x1c, 0x66, 0x74, 0x79, 0x70, 0x61, 0x76, 0x69, 0x66, 0x00, 0x00, 0x00, 0x00,
  0x6d, 0x69, 0x66, 0x31, 0x61, 0x76, 0x69, 0x66, 0x6d, 0x69, 0x61, 0x66,
]);
// ISO BMFF ftyp box with major brand "mif1" and compatible brand "avif"
const VALID_AVIF_MIF1 = new Uint8Array([
  0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x6d, 0x69, 0x66, 0x31, 0x00, 0x00, 0x00, 0x00,
  0x6d, 0x69, 0x61, 0x66, 0x61, 0x76, 0x69, 0x66,
]);
// Non-AVIF MP4 ftyp box (must be rejected even if renamed .avif)
const DISGUISED_MP4 = new Uint8Array([
  0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x6d, 0x70, 0x34, 0x32, 0x00, 0x00, 0x00, 0x00,
  0x69, 0x73, 0x6f, 0x6d, 0x6d, 0x70, 0x34, 0x32,
]);

describe('Raster magic-byte inspection, file size limits, and filename safety', () => {
  it('accepts valid PNG, JPEG, WebP, and AVIF binary headers (and rejects non-AVIF ftyp boxes)', () => {
    expect(detectRasterMagicBytes(VALID_PNG)).toEqual({
      mimeType: 'image/png',
      extension: '.png',
    });
    expect(detectRasterMagicBytes(VALID_JPEG)).toEqual({
      mimeType: 'image/jpeg',
      extension: '.jpg',
    });
    expect(detectRasterMagicBytes(VALID_WEBP)).toEqual({
      mimeType: 'image/webp',
      extension: '.webp',
    });
    expect(detectRasterMagicBytes(VALID_AVIF)).toEqual({
      mimeType: 'image/avif',
      extension: '.avif',
    });
    expect(detectRasterMagicBytes(VALID_AVIF_MIF1)).toEqual({
      mimeType: 'image/avif',
      extension: '.avif',
    });
    expect(detectRasterMagicBytes(DISGUISED_MP4)).toBeNull();

    const pngResult = inspectRasterUpload(VALID_PNG);
    expect(pngResult.ok).toBe(true);
    if (pngResult.ok) {
      expect(pngResult.detected.mimeType).toBe('image/png');
      expect(pngResult.sizeBytes).toBe(VALID_PNG.byteLength);
    }
  });

  it('rejects disguised SVG payloads even when renamed to .png', () => {
    const svgPayload = new TextEncoder().encode(
      '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><circle r="10"/></svg>',
    );
    const result = inspectRasterUpload(svgPayload);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe('VALIDATION_ERROR');
      expect(result.message.toLowerCase()).toContain('svg');
    }
  });

  it('rejects HTML/script files and empty uploads', () => {
    const htmlPayload = new TextEncoder().encode('<html><script>alert(1)</script></html>');
    const htmlResult = inspectRasterUpload(htmlPayload);
    expect(htmlResult.ok).toBe(false);
    if (!htmlResult.ok) {
      expect(htmlResult.code).toBe('VALIDATION_ERROR');
    }

    const emptyResult = inspectRasterUpload(new Uint8Array(0));
    expect(emptyResult.ok).toBe(false);
    if (!emptyResult.ok) {
      expect(emptyResult.code).toBe('VALIDATION_ERROR');
    }
  });

  it('rejects files larger than 2 MB with PAYLOAD_TOO_LARGE', () => {
    const oversized = new Uint8Array(MAX_IMAGE_UPLOAD_BYTES + 1);
    oversized.set(VALID_PNG, 0);

    const result = inspectRasterUpload(oversized);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe('PAYLOAD_TOO_LARGE');
    }
  });

  it('normalizes traversal filenames and blocks non-UUID storage keys', () => {
    expect(sanitizeOriginalFilename('../../../etc/passwd.png', '.png')).toBe('passwd.png');
    expect(sanitizeOriginalFilename('..\\..\\evil..file!.svg', '.jpg')).toBe('evil-file.jpg');
    expect(sanitizeOriginalFilename('   ', '.webp')).toBe('campus-image.webp');

    expect(() => resolveSafeStoragePath('../evil.png')).toThrow();
    expect(() => resolveSafeStoragePath('not-a-uuid.png')).toThrow();
    expect(() => resolveSafeStoragePath('550e8400-e29b-41d4-a716-446655440000.svg')).toThrow();
    expect(resolveSafeStoragePath('550e8400-e29b-41d4-a716-446655440000.png')).toContain(
      '550e8400-e29b-41d4-a716-446655440000.png',
    );
  });

  it('enforces the 20 uploads per 15 minutes rate limit', () => {
    const limiter = new SlidingWindowRateLimiter({
      maxAttempts: 20,
      windowMs: 15 * 60 * 1000,
    });
    const baseTime = 1_700_000_000_000;

    for (let i = 0; i < 20; i += 1) {
      expect(limiter.consume('staff-1:127.0.0.1', baseTime + i * 100).allowed).toBe(true);
    }

    const blocked = limiter.consume('staff-1:127.0.0.1', baseTime + 5_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });
});
