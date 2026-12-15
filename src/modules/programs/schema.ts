import { z } from 'zod';
import { optionalSafeUrlSchema, slugSchema } from '@/lib/validation/url';
import { programMetadataSchema } from './metadata';

export const AGE_GROUPS = ['Ages 8-11', 'Ages 11-14', 'Ages 14-18', 'All Ages (8-18)'] as const;
export const CONTENT_STATUSES = ['DRAFT', 'PUBLISHED'] as const;

export const programCreateSchema = z
  .object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(140),
    slug: slugSchema.optional(),
    ageGroup: z.enum(AGE_GROUPS),
    summary: z.string().trim().min(10, 'Summary must be at least 10 characters').max(320),
    bodyMarkdown: z.string().trim().min(10, 'Description is required').max(20000),
    duration: z.string().trim().max(80).nullable().optional(),
    format: z.string().trim().max(80).nullable().optional(),
    imageUrl: optionalSafeUrlSchema,
    imageAlt: z.string().trim().max(200).nullable().optional(),
    metadata: programMetadataSchema.optional(),
    status: z.enum(CONTENT_STATUSES).default('DRAFT'),
    isFeatured: z.boolean().default(false),
    sortOrder: z.number().int().min(0).max(1000).default(0),
  })
  .strict();

export const programUpdateSchema = programCreateSchema.partial().strict();

export type AgeGroupValue = (typeof AGE_GROUPS)[number];
export type ProgramCreateInput = z.infer<typeof programCreateSchema>;
export type ProgramUpdateInput = z.infer<typeof programUpdateSchema>;
