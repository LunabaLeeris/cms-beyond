import 'server-only';
import type { PrismaClient } from '@prisma/client';
import { prisma } from '@/server/db/prisma';
import { ValidationError } from '@/server/http/errors';
import { contactInquirySchema } from './schema';

export interface ContactInquiryResultDTO {
  id: string;
  topic: string;
  createdAt: string;
}

/**
 * Validates and persists a parent/guardian campus inquiry via parameterized Prisma queries.
 */
export async function createContactInquiry(
  rawInput: unknown,
  db: PrismaClient = prisma,
): Promise<ContactInquiryResultDTO> {
  const parsed = contactInquirySchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(
      'Please check the highlighted contact form fields.',
      parsed.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'body',
        message: issue.message,
      })),
    );
  }

  const created = await db.contactInquiry.create({
    data: {
      topic: parsed.data.topic,
      email: parsed.data.email.toLowerCase(),
      fullName: parsed.data.fullName,
      message: parsed.data.message,
      adultConsent: parsed.data.adultConsent,
    },
    select: {
      id: true,
      topic: true,
      createdAt: true,
    },
  });

  return {
    id: created.id,
    topic: created.topic,
    createdAt: created.createdAt.toISOString(),
  };
}
