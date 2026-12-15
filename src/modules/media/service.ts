import 'server-only';

import type { Prisma, Role } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { parseHeroConfig } from '@/modules/settings/hero-config';
import { CACHE_TAGS, invalidateTags } from '@/server/cache/tags';
import { prisma } from '@/server/db/prisma';
import {
  ConflictError,
  NotFoundError,
  PayloadTooLargeError,
  ValidationError,
  type FieldErrorDetail,
} from '@/server/http/errors';
import { inspectRasterUpload, sanitizeOriginalFilename } from '@/server/security/magic-bytes';
import { slugify } from '@/lib/validation/url';
import { writeAuditLog } from '@/modules/audit/service';
import { getMediaAssetById, type MediaAssetDTO, type MediaFolderDTO } from './dal';
import {
  getMediaAssetUrl,
  mediaAssetUpdateSchema,
  mediaExternalUrlSchema,
  mediaFolderCreateSchema,
  mediaFolderUpdateSchema,
  mediaUploadMetaSchema,
} from './schema';
import { deleteUploadedImage, writeUploadedImage } from './storage';

export interface MediaActor {
  id: string;
  email: string;
  role: Role;
}

function zodIssuesToDetails(
  issues: Array<{ path: (string | number | symbol)[]; message: string }>,
): FieldErrorDetail[] {
  return issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.map(String).join('.') : 'body',
    message: issue.message,
  }));
}

async function assertFolderExists(folderId: string): Promise<void> {
  const folder = await prisma.mediaFolder.findUnique({
    where: { id: folderId },
    select: { id: true },
  });
  if (!folder) {
    throw new NotFoundError('Selected media folder was not found.');
  }
}

export async function createMediaFolder(
  rawInput: unknown,
  actor: MediaActor,
): Promise<MediaFolderDTO> {
  const parsed = mediaFolderCreateSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Invalid folder details', zodIssuesToDetails(parsed.error.issues));
  }

  const slug = slugify(parsed.data.name);
  if (!slug || slug.length < 2) {
    throw new ValidationError('Invalid folder name', [
      { field: 'name', message: 'Folder name must include letters or numbers' },
    ]);
  }

  const existing = await prisma.mediaFolder.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (existing) {
    throw new ConflictError(`A folder with name "${parsed.data.name}" already exists.`);
  }

  const created = await prisma.mediaFolder.create({
    data: {
      name: parsed.data.name,
      slug,
    },
  });

  await writeAuditLog({
    actorId: actor.id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: 'MEDIA_FOLDER_CREATED',
    entityType: 'MediaFolder',
    entityId: created.id,
    summary: `Created media folder "${created.name}"`,
  });

  invalidateTags(CACHE_TAGS.MEDIA);

  return {
    id: created.id,
    name: created.name,
    slug: created.slug,
    assetCount: 0,
    createdAt: created.createdAt.toISOString(),
    updatedAt: created.updatedAt.toISOString(),
  };
}

export async function renameMediaFolder(
  id: string,
  rawInput: unknown,
  actor: MediaActor,
): Promise<MediaFolderDTO> {
  const parsed = mediaFolderUpdateSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Invalid folder details', zodIssuesToDetails(parsed.error.issues));
  }

  const existing = await prisma.mediaFolder.findUnique({
    where: { id },
    include: { _count: { select: { assets: true } } },
  });
  if (!existing) {
    throw new NotFoundError('Media folder not found.');
  }

  const nextSlug = slugify(parsed.data.name);
  if (!nextSlug || nextSlug.length < 2) {
    throw new ValidationError('Invalid folder name', [
      { field: 'name', message: 'Folder name must include letters or numbers' },
    ]);
  }

  if (nextSlug !== existing.slug) {
    const duplicate = await prisma.mediaFolder.findUnique({
      where: { slug: nextSlug },
      select: { id: true },
    });
    if (duplicate && duplicate.id !== id) {
      throw new ConflictError(`A folder with name "${parsed.data.name}" already exists.`);
    }
  }

  const updated = await prisma.mediaFolder.update({
    where: { id },
    data: {
      name: parsed.data.name,
      slug: nextSlug,
    },
    include: { _count: { select: { assets: true } } },
  });

  await writeAuditLog({
    actorId: actor.id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: 'MEDIA_FOLDER_UPDATED',
    entityType: 'MediaFolder',
    entityId: updated.id,
    summary: `Renamed media folder "${existing.name}" to "${updated.name}"`,
  });

  invalidateTags(CACHE_TAGS.MEDIA);

  return {
    id: updated.id,
    name: updated.name,
    slug: updated.slug,
    assetCount: updated._count.assets,
    createdAt: updated.createdAt.toISOString(),
    updatedAt: updated.updatedAt.toISOString(),
  };
}

export async function deleteMediaFolder(id: string, actor: MediaActor): Promise<void> {
  const existing = await prisma.mediaFolder.findUnique({
    where: { id },
    select: { id: true, name: true },
  });
  if (!existing) {
    throw new NotFoundError('Media folder not found.');
  }

  await prisma.mediaFolder.delete({ where: { id } });

  await writeAuditLog({
    actorId: actor.id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: 'MEDIA_FOLDER_DELETED',
    entityType: 'MediaFolder',
    entityId: existing.id,
    summary: `Deleted media folder "${existing.name}" (assets preserved in All Media)`,
  });

  invalidateTags(CACHE_TAGS.MEDIA);
}

export async function uploadMediaAsset(
  input: {
    bytes: Uint8Array;
    originalFilename?: string | null;
    altText: string;
    folderId?: string | null;
  },
  actor: MediaActor,
): Promise<MediaAssetDTO> {
  const parsedMeta = mediaUploadMetaSchema.safeParse({
    altText: input.altText,
    folderId: input.folderId ?? null,
  });
  if (!parsedMeta.success) {
    throw new ValidationError(
      'Invalid image metadata',
      zodIssuesToDetails(parsedMeta.error.issues),
    );
  }

  const inspection = inspectRasterUpload(input.bytes);
  if (!inspection.ok) {
    if (inspection.code === 'PAYLOAD_TOO_LARGE') {
      throw new PayloadTooLargeError(inspection.message);
    }
    throw new ValidationError(inspection.message, [{ field: 'file', message: inspection.message }]);
  }

  const folderId = parsedMeta.data.folderId ?? null;
  if (folderId) {
    await assertFolderExists(folderId);
  }

  const sanitizedName = sanitizeOriginalFilename(
    input.originalFilename,
    inspection.detected.extension,
  );
  const { storageKey } = await writeUploadedImage(input.bytes, inspection.detected.extension);

  try {
    const created = await prisma.mediaAsset.create({
      data: {
        source: 'UPLOAD',
        originalName: sanitizedName,
        storageKey,
        externalUrl: null,
        mimeType: inspection.detected.mimeType,
        sizeBytes: inspection.sizeBytes,
        altText: parsedMeta.data.altText,
        folderId,
        uploadedById: actor.id,
      },
      select: { id: true },
    });

    await writeAuditLog({
      actorId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'MEDIA_UPLOADED',
      entityType: 'MediaAsset',
      entityId: created.id,
      summary: `Uploaded verified ${inspection.detected.mimeType} asset "${sanitizedName}"`,
      metadata: {
        mimeType: inspection.detected.mimeType,
        sizeBytes: inspection.sizeBytes,
        folderId,
      },
    });

    invalidateTags(CACHE_TAGS.MEDIA);

    const dto = await getMediaAssetById(created.id);
    if (!dto) {
      throw new NotFoundError('Uploaded asset could not be loaded.');
    }
    return dto;
  } catch (error) {
    // Clean up orphaned disk file if database persistence failed
    await deleteUploadedImage(storageKey).catch(() => undefined);
    throw error;
  }
}

export async function createExternalMediaAsset(
  rawInput: unknown,
  actor: MediaActor,
): Promise<MediaAssetDTO> {
  const parsed = mediaExternalUrlSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(
      'Invalid external media details',
      zodIssuesToDetails(parsed.error.issues),
    );
  }

  const folderId = parsed.data.folderId ?? null;
  if (folderId) {
    await assertFolderExists(folderId);
  }

  const created = await prisma.mediaAsset.create({
    data: {
      source: 'EXTERNAL_URL',
      originalName: parsed.data.originalName,
      storageKey: null,
      externalUrl: parsed.data.externalUrl,
      mimeType: 'external/url',
      sizeBytes: 0,
      altText: parsed.data.altText,
      folderId,
      uploadedById: actor.id,
    },
    select: { id: true },
  });

  await writeAuditLog({
    actorId: actor.id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: 'MEDIA_EXTERNAL_ADDED',
    entityType: 'MediaAsset',
    entityId: created.id,
    summary: `Added external media "${parsed.data.originalName}"`,
    metadata: {
      externalUrl: parsed.data.externalUrl,
      folderId,
    },
  });

  invalidateTags(CACHE_TAGS.MEDIA);

  const dto = await getMediaAssetById(created.id);
  if (!dto) {
    throw new NotFoundError('External media asset could not be loaded.');
  }
  return dto;
}

export async function updateMediaAsset(
  id: string,
  rawInput: unknown,
  actor: MediaActor,
): Promise<MediaAssetDTO> {
  const parsed = mediaAssetUpdateSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(
      'Invalid media update payload',
      zodIssuesToDetails(parsed.error.issues),
    );
  }

  const existing = await prisma.mediaAsset.findUnique({
    where: { id },
    select: { id: true, originalName: true },
  });
  if (!existing) {
    throw new NotFoundError('Media asset not found.');
  }

  if (parsed.data.folderId !== undefined && parsed.data.folderId !== null) {
    await assertFolderExists(parsed.data.folderId);
  }

  await prisma.mediaAsset.update({
    where: { id },
    data: {
      ...(parsed.data.altText !== undefined ? { altText: parsed.data.altText } : {}),
      ...(parsed.data.folderId !== undefined ? { folderId: parsed.data.folderId } : {}),
    },
  });

  await writeAuditLog({
    actorId: actor.id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: 'MEDIA_UPDATED',
    entityType: 'MediaAsset',
    entityId: existing.id,
    summary: `Updated media asset "${existing.originalName}"`,
  });

  invalidateTags(CACHE_TAGS.MEDIA);

  const dto = await getMediaAssetById(id);
  if (!dto) {
    throw new NotFoundError('Media asset not found.');
  }
  return dto;
}

export async function deleteMediaAsset(id: string, actor: MediaActor): Promise<void> {
  const existing = await prisma.mediaAsset.findUnique({
    where: { id },
    select: {
      id: true,
      originalName: true,
      source: true,
      storageKey: true,
      externalUrl: true,
    },
  });
  if (!existing) {
    throw new NotFoundError('Media asset not found.');
  }

  const assetUrl = getMediaAssetUrl(existing);

  const currentSettings = await prisma.siteSettings.findUnique({
    where: { id: 'default' },
    select: { heroConfig: true },
  });
  const parsedHeroConfig = currentSettings ? parseHeroConfig(currentSettings.heroConfig) : null;
  const clearBgImage = Boolean(parsedHeroConfig && parsedHeroConfig.bgImageUrl === assetUrl);
  const nextHeroConfig = clearBgImage && parsedHeroConfig
    ? { ...parsedHeroConfig, bgType: 'COLOR' as const, bgImageUrl: null }
    : null;

  const [clearedSettings, clearedPrograms, clearedNews] = await prisma.$transaction([
    prisma.siteSettings.updateMany({
      where: { heroImageUrl: assetUrl },
      data: { heroImageUrl: null, heroImageAlt: null },
    }),
    prisma.program.updateMany({
      where: { imageUrl: assetUrl },
      data: { imageUrl: null, imageAlt: null },
    }),
    prisma.newsItem.updateMany({
      where: { imageUrl: assetUrl },
      data: { imageUrl: null, imageAlt: null },
    }),
    ...(clearBgImage && nextHeroConfig
      ? [
          prisma.siteSettings.update({
            where: { id: 'default' },
            data: { heroConfig: nextHeroConfig as unknown as Prisma.InputJsonValue },
          }),
        ]
      : []),
    prisma.mediaAsset.delete({ where: { id } }),
  ]);

  if (existing.source === 'UPLOAD' && existing.storageKey) {
    await deleteUploadedImage(existing.storageKey).catch(() => undefined);
  }

  const clearedRefs =
    clearedSettings.count +
    (clearBgImage ? 1 : 0) +
    clearedPrograms.count +
    clearedNews.count;

  invalidateTags(
    CACHE_TAGS.MEDIA,
    ...(clearedSettings.count > 0 || clearBgImage ? [CACHE_TAGS.SETTINGS] : []),
    ...(clearedPrograms.count > 0 ? [CACHE_TAGS.PROGRAMS] : []),
    ...(clearedNews.count > 0 ? [CACHE_TAGS.NEWS] : []),
  );

  if (clearedRefs > 0) {
    try {
      revalidatePath('/');
      revalidatePath('/programs');
      revalidatePath('/news');
    } catch {
      // Ignore outside of Next.js request context (e.g. unit/integration tests)
    }
  }

  await writeAuditLog({
    actorId: actor.id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: 'MEDIA_DELETED',
    entityType: 'MediaAsset',
    entityId: existing.id,
    summary:
      clearedRefs > 0
        ? `Deleted media asset "${existing.originalName}" and cleared ${clearedRefs} reference(s)`
        : `Deleted media asset "${existing.originalName}"`,
    metadata: { clearedRefs },
  });
}
