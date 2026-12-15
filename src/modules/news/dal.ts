import 'server-only';
import { Prisma, type ContentStatus, type NewsType, type PrismaClient } from '@prisma/client';
import { slugify } from '@/lib/validation/url';
import type { StaffSessionUser } from '@/server/auth/guard';
import { prisma } from '@/server/db/prisma';
import { ConflictError, NotFoundError, ValidationError } from '@/server/http/errors';
import type { NewsCreateInput, NewsUpdateInput } from './schema';

export interface AdminNewsDTO {
  id: string;
  slug: string;
  title: string;
  type: NewsType;
  excerpt: string;
  bodyMarkdown: string;
  imageUrl: string | null;
  imageAlt: string | null;
  eventDate: string | null;
  eventLocation: string | null;
  status: ContentStatus;
  isFeatured: boolean;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

function mapNews(row: {
  id: string;
  slug: string;
  title: string;
  type: NewsType;
  excerpt: string;
  bodyMarkdown: string;
  imageUrl: string | null;
  imageAlt: string | null;
  eventDate: Date | null;
  eventLocation: string | null;
  status: ContentStatus;
  isFeatured: boolean;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}): AdminNewsDTO {
  return {
    ...row,
    eventDate: row.eventDate ? row.eventDate.toISOString() : null,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function parseOptionalDate(raw: string | null | undefined): Date | null {
  if (!raw) return null;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export async function listAdminNews(db: PrismaClient = prisma): Promise<AdminNewsDTO[]> {
  const rows = await db.newsItem.findMany({
    orderBy: [{ updatedAt: 'desc' }],
  });
  return rows.map(mapNews);
}

export async function getAdminNewsById(
  id: string,
  db: PrismaClient = prisma,
): Promise<AdminNewsDTO> {
  const row = await db.newsItem.findUnique({ where: { id } });
  if (!row) {
    throw new NotFoundError('News item not found');
  }
  return mapNews(row);
}

export async function createAdminNews(
  input: NewsCreateInput,
  actor: StaffSessionUser,
  db: PrismaClient = prisma,
): Promise<AdminNewsDTO> {
  const resolvedSlug = input.slug?.trim() || slugify(input.title);
  if (resolvedSlug.length < 2) {
    throw new ValidationError('Unable to generate a valid slug from title', [
      { field: 'slug', message: 'Provide a slug of at least 2 lowercase characters' },
    ]);
  }

  const existingSlug = await db.newsItem.findUnique({
    where: { slug: resolvedSlug },
    select: { id: true },
  });
  if (existingSlug) {
    throw new ConflictError(`A post with slug "${resolvedSlug}" already exists`);
  }

  try {
    const created = await db.$transaction(async (tx) => {
      const item = await tx.newsItem.create({
        data: {
          title: input.title,
          slug: resolvedSlug,
          type: input.type,
          excerpt: input.excerpt,
          bodyMarkdown: input.bodyMarkdown,
          imageUrl: input.imageUrl ?? null,
          imageAlt: input.imageAlt || null,
          eventDate: parseOptionalDate(input.eventDate),
          eventLocation: input.eventLocation || null,
          status: input.status,
          isFeatured: input.isFeatured,
          publishedAt: input.status === 'PUBLISHED' ? new Date() : null,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          actorEmail: actor.email,
          actorRole: actor.role,
          action: input.status === 'PUBLISHED' ? 'NEWS_PUBLISHED' : 'NEWS_CREATED',
          entityType: 'NewsItem',
          entityId: item.id,
          summary:
            input.status === 'PUBLISHED'
              ? `Published ${item.type.toLowerCase()}: ${item.title}`
              : `Saved draft ${item.type.toLowerCase()}: ${item.title}`,
          metadata: { slug: item.slug, type: item.type, status: item.status },
        },
      });

      return item;
    });

    return mapNews(created);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new ConflictError(`A post with slug "${resolvedSlug}" already exists`);
    }
    throw error;
  }
}

export async function updateAdminNews(
  id: string,
  input: NewsUpdateInput,
  actor: StaffSessionUser,
  db: PrismaClient = prisma,
): Promise<AdminNewsDTO> {
  const existing = await db.newsItem.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('News item not found');
  }

  const nextSlug = input.slug !== undefined ? input.slug.trim() : existing.slug;
  if (nextSlug !== existing.slug) {
    const conflict = await db.newsItem.findUnique({
      where: { slug: nextSlug },
      select: { id: true },
    });
    if (conflict) {
      throw new ConflictError(`A post with slug "${nextSlug}" already exists`);
    }
  }

  const nextStatus = input.status ?? existing.status;
  let nextPublishedAt = existing.publishedAt;
  if (nextStatus === 'PUBLISHED' && !existing.publishedAt) {
    nextPublishedAt = new Date();
  } else if (nextStatus === 'DRAFT') {
    nextPublishedAt = null;
  }

  const action =
    existing.status !== 'PUBLISHED' && nextStatus === 'PUBLISHED'
      ? 'NEWS_PUBLISHED'
      : existing.status === 'PUBLISHED' && nextStatus === 'DRAFT'
        ? 'NEWS_UNPUBLISHED'
        : 'NEWS_UPDATED';

  try {
    const updated = await db.$transaction(async (tx) => {
      const item = await tx.newsItem.update({
        where: { id },
        data: {
          ...(input.title !== undefined ? { title: input.title } : {}),
          ...(input.slug !== undefined ? { slug: nextSlug } : {}),
          ...(input.type !== undefined ? { type: input.type } : {}),
          ...(input.excerpt !== undefined ? { excerpt: input.excerpt } : {}),
          ...(input.bodyMarkdown !== undefined ? { bodyMarkdown: input.bodyMarkdown } : {}),
          ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl ?? null } : {}),
          ...(input.imageAlt !== undefined ? { imageAlt: input.imageAlt || null } : {}),
          ...(input.eventDate !== undefined ? { eventDate: parseOptionalDate(input.eventDate) } : {}),
          ...(input.eventLocation !== undefined ? { eventLocation: input.eventLocation || null } : {}),
          ...(input.status !== undefined ? { status: nextStatus, publishedAt: nextPublishedAt } : {}),
          ...(input.isFeatured !== undefined ? { isFeatured: input.isFeatured } : {}),
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          actorEmail: actor.email,
          actorRole: actor.role,
          action,
          entityType: 'NewsItem',
          entityId: item.id,
          summary:
            action === 'NEWS_PUBLISHED'
              ? `Published ${item.type.toLowerCase()}: ${item.title}`
              : action === 'NEWS_UNPUBLISHED'
                ? `Reverted ${item.type.toLowerCase()} to draft: ${item.title}`
                : `Updated ${item.type.toLowerCase()}: ${item.title}`,
          metadata: { slug: item.slug, type: item.type, status: item.status },
        },
      });

      return item;
    });

    return mapNews(updated);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new ConflictError(`A post with slug "${nextSlug}" already exists`);
    }
    throw error;
  }
}

export async function deleteAdminNews(
  id: string,
  actor: StaffSessionUser,
  db: PrismaClient = prisma,
): Promise<{ slug: string }> {
  const existing = await db.newsItem.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('News item not found');
  }

  await db.$transaction(async (tx) => {
    await tx.newsItem.delete({ where: { id } });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'NEWS_DELETED',
        entityType: 'NewsItem',
        entityId: id,
        summary: `Deleted ${existing.type.toLowerCase()}: ${existing.title}`,
        metadata: { slug: existing.slug, type: existing.type },
      },
    });
  });

  return { slug: existing.slug };
}
