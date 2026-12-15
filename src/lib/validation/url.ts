import { z } from 'zod';

const CONTROL_CHARS_REGEX = /[\u0000-\u001F\u007F]/;

/**
 * Validates that a URL is either:
 * - A single-slash relative path (e.g. "/programs/robotics" or "/#admissions"), or
 * - An absolute http:// or https:// URL.
 *
 * Rejects javascript:, data:, vbscript:, file:, protocol-relative //evil.com,
 * and control characters to block URL-scheme XSS vectors.
 */
export function isSafeUrl(raw: string): boolean {
  const value = raw.trim();
  if (!value || CONTROL_CHARS_REGEX.test(value)) {
    return false;
  }

  // Allow relative single-slash paths (but never protocol-relative //host or /\host)
  if (value.startsWith('/')) {
    if (value.startsWith('//') || value.startsWith('/\\')) {
      return false;
    }
    return !/\s/.test(value);
  }

  // Allow in-page anchor links like "#programs"
  if (value.startsWith('#')) {
    return /^#[a-zA-Z0-9_-]+$/.test(value);
  }

  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const safeUrlSchema = z
  .string()
  .trim()
  .min(1, 'URL is required')
  .max(2048, 'URL is too long')
  .refine(isSafeUrl, {
    message: 'URL must start with https://, http://, /, or #',
  });

export const optionalSafeUrlSchema = z
  .union([z.literal(''), z.null(), safeUrlSchema])
  .optional()
  .transform((val) => (val === '' || val === undefined ? null : val));

export const slugSchema = z
  .string()
  .trim()
  .min(2, 'Slug must be at least 2 characters')
  .max(96, 'Slug must be at most 96 characters')
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug may only contain lowercase letters, numbers, and hyphens');

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96);
}
