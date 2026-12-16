import { z } from 'zod';

export const SECTION_KEYS = [
  'ANNOUNCEMENT',
  'HERO',
  'STATS',
  'PROGRAMS',
  'NEWS',
  'ABOUT_CTA',
  'FAQ',
  'CONTACT',
] as const;

export const sectionKeySchema = z.enum(SECTION_KEYS);

export const landingSectionItemSchema = z
  .object({
    key: sectionKeySchema,
    heading: z.string().trim().max(140).nullable().optional(),
    subtitle: z.string().trim().max(320).nullable().optional(),
    isVisible: z.boolean(),
    sortOrder: z.number().int().min(0).max(50),
  })
  .strict();

export const landingSectionsUpdateSchema = z
  .object({
    sections: z
      .array(landingSectionItemSchema)
      .min(1, 'At least one section is required')
      .max(20)
      .refine(
        (items) => new Set(items.map((item) => item.key)).size === items.length,
        'Duplicate section keys are not allowed',
      ),
  })
  .strict();

export type SectionKeyValue = (typeof SECTION_KEYS)[number];
export type LandingSectionItemInput = z.infer<typeof landingSectionItemSchema>;
export type LandingSectionsUpdateInput = z.infer<typeof landingSectionsUpdateSchema>;
