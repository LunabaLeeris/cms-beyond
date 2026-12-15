import 'server-only';

import type { MediaSource, Role } from '@prisma/client';
import { CACHE_TAGS, cachedQuery } from '@/server/cache/tags';
import { prisma } from '@/server/db/prisma';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MEDIA_STORAGE_QUOTA_BYTES,
  getMediaAssetUrl,
  type AllowedImageMimeType,
} from './schema';

export interface MediaFolderDTO {
  id: string;
  name: string;
  slug: string;
  assetCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface MediaAssetDTO {
  id: string;
  source: MediaSource;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  altText: string;
  url: string;
  externalUrl: string | null;
  folderId: string | null;
  folderName: string | null;
  uploadedByName: string | null;
  uploadedByRole: Role | null;
  usageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface MediaLibrarySnapshot {
  folders: MediaFolderDTO[];
  assets: MediaAssetDTO[];
  totalAssetCount: number;
  totalBytes: number;
  quotaBytes: number;
}

export interface MediaServeRecord {
  id: string;
  storageKey: string;
  mimeType: AllowedImageMimeType;
  sizeBytes: number;
}

async function computeUsageCounts(): Promise<Map<string, number>> {
  const [settings, programs, newsItems] = await Promise.all([
    prisma.siteSettings.findFirst({ select: { heroImageUrl: true } }),
    prisma.program.findMany({
      where: { imageUrl: { not: null } },
      select: { imageUrl: true },
    }),
    prisma.newsItem.findMany({
      where: { imageUrl: { not: null } },
      select: { imageUrl: true },
    }),
  ]);

  const counts = new Map<string, number>();
  const bump = (url: string | null | undefined) => {
    const clean = url?.trim();
    if (!clean) return;
    counts.set(clean, (counts.get(clean) ?? 0) + 1);
  };

  bump(settings?.heroImageUrl);
  for (const row of programs) bump(row.imageUrl);
  for (const row of newsItems) bump(row.imageUrl);

  return counts;
}

export async function listMediaFolders(): Promise<MediaFolderDTO[]> {
  const folders = await prisma.mediaFolder.findMany({
    orderBy: { name: 'asc' },
    include: {
      _count: {
        select: { assets: true },
      },
    },
  });

  return folders.map((folder) => ({
    id: folder.id,
    name: folder.name,
    slug: folder.slug,
    assetCount: folder._count.assets,
    createdAt: folder.createdAt.toISOString(),
    updatedAt: folder.updatedAt.toISOString(),
  }));
}

export async function listMediaLibrary(options?: {
  folderId?: string | null;
  search?: string | null;
}): Promise<MediaLibrarySnapshot> {
  const folderIdFilter = options?.folderId?.trim() || null;
  const searchTerm = options?.search?.trim() || null;

  const where = {
    ...(folderIdFilter === 'unfiled'
      ? { folderId: null }
      : folderIdFilter
        ? { folderId: folderIdFilter }
        : {}),
    ...(searchTerm
      ? {
          OR: [
            { originalName: { contains: searchTerm, mode: 'insensitive' as const } },
            { altText: { contains: searchTerm, mode: 'insensitive' as const } },
          ],
        }
      : {}),
  };

  const [folders, assets, aggregate, usageCounts] = await Promise.all([
    listMediaFolders(),
    prisma.mediaAsset.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        folder: { select: { id: true, name: true } },
        uploadedBy: { select: { name: true, role: true } },
      },
    }),
    prisma.mediaAsset.aggregate({
      _count: { id: true },
      _sum: { sizeBytes: true },
    }),
    computeUsageCounts(),
  ]);

  const assetDtos: MediaAssetDTO[] = assets.map((asset) => {
    const url = getMediaAssetUrl(asset);
    return {
      id: asset.id,
      source: asset.source,
      originalName: asset.originalName,
      mimeType: asset.mimeType,
      sizeBytes: asset.sizeBytes,
      altText: asset.altText,
      url,
      externalUrl: asset.externalUrl,
      folderId: asset.folderId,
      folderName: asset.folder?.name ?? null,
      uploadedByName: asset.uploadedBy?.name ?? null,
      uploadedByRole: asset.uploadedBy?.role ?? null,
      usageCount: usageCounts.get(url) ?? 0,
      createdAt: asset.createdAt.toISOString(),
      updatedAt: asset.updatedAt.toISOString(),
    };
  });

  return {
    folders,
    assets: assetDtos,
    totalAssetCount: aggregate._count.id,
    totalBytes: aggregate._sum.sizeBytes ?? 0,
    quotaBytes: MEDIA_STORAGE_QUOTA_BYTES,
  };
}

export function getCachedMediaLibrary(): Promise<MediaLibrarySnapshot> {
  return cachedQuery(
    ['admin:media-library'],
    [CACHE_TAGS.MEDIA, CACHE_TAGS.SETTINGS, CACHE_TAGS.PROGRAMS, CACHE_TAGS.NEWS],
    () => listMediaLibrary(),
  );
}

export async function getMediaAssetById(id: string): Promise<MediaAssetDTO | null> {
  const [asset, usageCounts] = await Promise.all([
    prisma.mediaAsset.findUnique({
      where: { id },
      include: {
        folder: { select: { id: true, name: true } },
        uploadedBy: { select: { name: true, role: true } },
      },
    }),
    computeUsageCounts(),
  ]);

  if (!asset) return null;

  const url = getMediaAssetUrl(asset);
  return {
    id: asset.id,
    source: asset.source,
    originalName: asset.originalName,
    mimeType: asset.mimeType,
    sizeBytes: asset.sizeBytes,
    altText: asset.altText,
    url,
    externalUrl: asset.externalUrl,
    folderId: asset.folderId,
    folderName: asset.folder?.name ?? null,
    uploadedByName: asset.uploadedBy?.name ?? null,
    uploadedByRole: asset.uploadedBy?.role ?? null,
    usageCount: usageCounts.get(url) ?? 0,
    createdAt: asset.createdAt.toISOString(),
    updatedAt: asset.updatedAt.toISOString(),
  };
}

/**
 * Public-safe lookup for GET /api/v1/media/[id].
 * Only returns UPLOAD assets with a verified raster MIME type and storage key.
 */
export async function getMediaAssetForServing(id: string): Promise<MediaServeRecord | null> {
  const trimmedId = id.trim();
  if (!trimmedId || trimmedId.length > 64) {
    return null;
  }

  const asset = await prisma.mediaAsset.findUnique({
    where: { id: trimmedId },
    select: {
      id: true,
      source: true,
      storageKey: true,
      mimeType: true,
      sizeBytes: true,
    },
  });

  if (!asset || asset.source !== 'UPLOAD' || !asset.storageKey) {
    return null;
  }

  const isAllowedMime = (ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(asset.mimeType);
  if (!isAllowedMime) {
    return null;
  }

  return {
    id: asset.id,
    storageKey: asset.storageKey,
    mimeType: asset.mimeType as AllowedImageMimeType,
    sizeBytes: asset.sizeBytes,
  };
}
