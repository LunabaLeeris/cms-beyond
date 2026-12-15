import 'server-only';
import type { Prisma, Role } from '@prisma/client';
import { CACHE_TAGS, invalidateTags } from '@/server/cache/tags';
import { prisma } from '@/server/db/prisma';

export interface AuditLogInput {
  actorId?: string | null;
  actorEmail?: string | null;
  actorRole?: Role | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
  metadata?: Prisma.InputJsonValue;
}

/**
 * Records security and content governance events to the AuditLog table.
 * Never throws so audit failures cannot break login or content mutations.
 */
export async function writeAuditLog(input: AuditLogInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: input.actorId ?? null,
        actorEmail: input.actorEmail ?? null,
        actorRole: input.actorRole ?? null,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        summary: input.summary,
        metadata: input.metadata,
      },
    });
    invalidateTags(CACHE_TAGS.AUDIT);
  } catch (error) {
    if (process.env.NODE_ENV !== 'test') {
      console.error('Failed to write audit log entry:', error);
    }
  }
}
