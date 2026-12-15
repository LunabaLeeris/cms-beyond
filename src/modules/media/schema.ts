import { z } from 'zod';
import { safeUrlSchema } from '@/lib/validation/url';

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
] as const;
export type AllowedImageMimeType = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

export const MAX_IMAGE_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB
export const MEDIA_STORAGE_QUOTA_BYTES = 100 * 1024 * 1024; // 100 MB workspace display quota

export const mediaFolderCreateSchema = z
  .object({
    name: z.string().trim().min(2, 'Folder name must be at least 2 characters').max(60),
  })
  .strict();

export const mediaFolderUpdateSchema = z
  .object({
    name: z.string().trim().min(2, 'Folder name must be at least 2 characters').max(60),
  })
  .strict();

export const mediaUploadMetaSchema = z
  .object({
    altText: z.string().trim().min(2, 'Alt text must be at least 2 characters').max(200),
    folderId: z.string().trim().min(1).nullable().optional(),
  })
  .strict();

export const mediaExternalUrlSchema = z
  .object({
    externalUrl: safeUrlSchema.refine(
      (url) => url.startsWith('https://') || url.startsWith('http://'),
      'External media must use an https:// or http:// URL',
    ),
    originalName: z.string().trim().min(1, 'Name is required').max(120),
    altText: z.string().trim().min(2, 'Alt text is required for accessibility').max(200),
    folderId: z.string().trim().min(1).nullable().optional(),
  })
  .strict();

export const mediaAssetUpdateSchema = z
  .object({
    altText: z.string().trim().min(2, 'Alt text is required').max(200).optional(),
    folderId: z.string().trim().min(1).nullable().optional(),
  })
  .strict();

export function getMediaAssetUrl(asset: {
  id: string;
  source: 'UPLOAD' | 'EXTERNAL_URL';
  externalUrl: string | null;
}): string {
  if (asset.source === 'EXTERNAL_URL' && asset.externalUrl) {
    return asset.externalUrl;
  }
  return `/api/v1/media/${asset.id}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes <= 0) return 'External';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB`;
}

export type MediaFolderCreateInput = z.infer<typeof mediaFolderCreateSchema>;
export type MediaFolderUpdateInput = z.infer<typeof mediaFolderUpdateSchema>;
export type MediaUploadMetaInput = z.infer<typeof mediaUploadMetaSchema>;
export type MediaExternalUrlInput = z.infer<typeof mediaExternalUrlSchema>;
export type MediaAssetUpdateInput = z.infer<typeof mediaAssetUpdateSchema>;
