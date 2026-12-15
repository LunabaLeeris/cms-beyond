import 'server-only';

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { AllowedImageExtension } from '@/server/security/magic-bytes';

const UUID_STORAGE_KEY_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp|avif)$/i;

/**
 * Resolves the configured disk upload directory (outside public/).
 */
export function getUploadDirectory(): string {
  const configured = process.env.UPLOAD_DIR?.trim() || './uploads';
  return path.resolve(process.cwd(), configured);
}

/**
 * Validates that a storage key is a flat UUID+extension filename and resolves
 * strictly inside the configured upload root to block path traversal.
 */
export function resolveSafeStoragePath(storageKey: string): string {
  if (!UUID_STORAGE_KEY_REGEX.test(storageKey)) {
    throw new Error('Invalid media storage key format');
  }

  const rootDir = getUploadDirectory();
  const safeBase = path.basename(storageKey);
  const targetPath = path.resolve(rootDir, safeBase);
  const rootPrefix = rootDir.endsWith(path.sep) ? rootDir : `${rootDir}${path.sep}`;

  if (!targetPath.startsWith(rootPrefix)) {
    throw new Error('Media path escapes configured upload directory');
  }

  return targetPath;
}

export async function writeUploadedImage(
  bytes: Uint8Array,
  extension: AllowedImageExtension,
): Promise<{ storageKey: string; filePath: string }> {
  const rootDir = getUploadDirectory();
  await fs.mkdir(rootDir, { recursive: true });

  const storageKey = `${crypto.randomUUID()}${extension}`;
  const filePath = resolveSafeStoragePath(storageKey);

  await fs.writeFile(filePath, Buffer.from(bytes), { flag: 'wx' });
  return { storageKey, filePath };
}

export async function readUploadedImage(storageKey: string): Promise<Buffer | null> {
  try {
    const filePath = resolveSafeStoragePath(storageKey);
    return await fs.readFile(filePath);
  } catch {
    return null;
  }
}

export async function deleteUploadedImage(storageKey: string): Promise<void> {
  try {
    const filePath = resolveSafeStoragePath(storageKey);
    await fs.unlink(filePath);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException | undefined)?.code;
    if (code !== 'ENOENT') {
      throw err;
    }
  }
}
