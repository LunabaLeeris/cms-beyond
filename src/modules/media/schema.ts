import { z } from 'zod';
import { safeUrlSchema } from '@/lib/validation/url';

export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_IMAGE_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB

export const mediaFolderCreateSchema = z
  .object({
    name: z.string().trim().min(2, 'Folder name must be at least 2 characters').max(60),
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

export type MediaFolderCreateInput = z.infer<typeof mediaFolderCreateSchema>;
export type MediaExternalUrlInput = z.infer<typeof mediaExternalUrlSchema>;
export type MediaAssetUpdateInput = z.infer<typeof mediaAssetUpdateSchema>;
