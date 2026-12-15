import { z } from 'zod';

export const programTestimonialSchema = z
  .object({
    quote: z.string().trim().min(4, 'Quote must be at least 4 characters').max(320),
    author: z.string().trim().min(2, 'Author is required').max(100),
    rating: z.number().min(1).max(5).default(5),
  })
  .strict();

export const programMetadataSchema = z
  .object({
    enrollmentText: z.string().trim().max(60).nullable().optional(),
    rating: z.number().min(1).max(5).nullable().optional(),
    reviewCount: z.number().int().min(0).max(10000).nullable().optional(),
    mentorRatio: z.string().trim().max(60).nullable().optional(),
    kitNote: z.string().trim().max(80).nullable().optional(),
    cohortTitle: z.string().trim().max(80).nullable().optional(),
    outcomes: z.array(z.string().trim().min(1).max(40)).max(6).default([]),
    testimonials: z.array(programTestimonialSchema).max(6).default([]),
    useDarkCard: z.boolean().default(false),
  })
  .strict();

export type ProgramTestimonial = z.infer<typeof programTestimonialSchema>;
export type ProgramMetadata = z.infer<typeof programMetadataSchema>;

export const EMPTY_PROGRAM_METADATA: ProgramMetadata = {
  enrollmentText: null,
  rating: null,
  reviewCount: null,
  mentorRatio: null,
  kitNote: null,
  cohortTitle: null,
  outcomes: [],
  testimonials: [],
  useDarkCard: false,
};

export function parseProgramMetadata(raw: unknown): ProgramMetadata {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...EMPTY_PROGRAM_METADATA, outcomes: [], testimonials: [] };
  }

  const parsed = programMetadataSchema.safeParse({
    ...EMPTY_PROGRAM_METADATA,
    ...(raw as Record<string, unknown>),
  });

  if (parsed.success) {
    return parsed.data;
  }

  return { ...EMPTY_PROGRAM_METADATA, outcomes: [], testimonials: [] };
}

export function formatRatingLabel(rating: number | null | undefined, reviewCount?: number | null): string | null {
  if (typeof rating !== 'number' || Number.isNaN(rating)) return null;
  const fixed = rating.toFixed(1);
  if (typeof reviewCount === 'number' && reviewCount > 0) {
    return `★ ${fixed} (${reviewCount})`;
  }
  return `★ ${fixed}`;
}
