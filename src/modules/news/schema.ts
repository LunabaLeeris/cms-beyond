import { z } from 'zod';
import { optionalSafeUrlSchema, slugSchema } from '@/lib/validation/url';

export const NEWS_TYPES = ['NEWS', 'EVENT', 'ANNOUNCEMENT'] as const;
export const NEWS_STATUSES = ['DRAFT', 'PUBLISHED'] as const;

const optionalDateStringSchema = z
  .union([z.literal(''), z.null(), z.string().datetime({ offset: true }), z.string().date()])
  .optional()
  .transform((val) => (val === '' || val === undefined ? null : val));

export const newsCreateSchema = z
  .object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(160),
    slug: slugSchema.optional(),
    type: z.enum(NEWS_TYPES).default('NEWS'),
    excerpt: z.string().trim().min(10, 'Excerpt must be at least 10 characters').max(320),
    bodyMarkdown: z.string().trim().min(10, 'Article body is required').max(25000),
    imageUrl: optionalSafeUrlSchema,
    imageAlt: z.string().trim().max(200).nullable().optional(),
    eventDate: optionalDateStringSchema,
    eventLocation: z.string().trim().max(140).nullable().optional(),
    status: z.enum(NEWS_STATUSES).default('DRAFT'),
    isFeatured: z.boolean().default(false),
  })
  .strict();

export const newsUpdateSchema = newsCreateSchema.partial().strict();

export type NewsTypeValue = (typeof NEWS_TYPES)[number];
export type NewsCreateInput = z.infer<typeof newsCreateSchema>;
export type NewsUpdateInput = z.infer<typeof newsUpdateSchema>;
