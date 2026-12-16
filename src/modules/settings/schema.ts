import { z } from 'zod';
import { optionalSafeUrlSchema, safeUrlSchema } from '@/lib/validation/url';
import { faqItemsSchema } from './faq-config';
import { heroConfigSchema } from './hero-config';

export const siteSettingsUpdateSchema = z
  .object({
    schoolName: z.string().trim().min(2, 'School name is required').max(120),
    tagline: z.string().trim().min(2, 'Tagline is required').max(200),
    contactEmail: z.string().trim().email('Enter a valid contact email').max(160),
    contactPhone: z.string().trim().max(40).nullable().optional(),
    campusAddress: z.string().trim().max(240).nullable().optional(),
    announcementEnabled: z.boolean(),
    announcementText: z.string().trim().max(240).nullable().optional(),
    announcementLinkLabel: z.string().trim().max(60).nullable().optional(),
    announcementLinkUrl: optionalSafeUrlSchema,
    heroEyebrow: z.string().trim().max(80).nullable().optional(),
    heroHeadline: z.string().trim().min(4, 'Hero headline is required').max(160),
    heroSubheadline: z.string().trim().min(10, 'Hero subheadline is required').max(400),
    heroPrimaryCtaLabel: z.string().trim().min(1, 'Primary CTA label is required').max(60),
    heroPrimaryCtaUrl: safeUrlSchema,
    heroSecondaryCtaLabel: z.string().trim().max(60).nullable().optional(),
    heroSecondaryCtaUrl: optionalSafeUrlSchema,
    heroImageUrl: optionalSafeUrlSchema,
    heroImageAlt: z.string().trim().max(200).nullable().optional(),
    heroConfig: heroConfigSchema.optional(),
    aboutHeading: z.string().trim().min(4, 'About heading is required').max(140),
    aboutBody: z.string().trim().min(10, 'About description is required').max(1200),
    admissionsCtaLabel: z.string().trim().min(1, 'Admissions CTA label is required').max(60),
    admissionsCtaUrl: safeUrlSchema,
    faqItems: faqItemsSchema.optional(),
    footerNote: z.string().trim().max(240).nullable().optional(),
  })
  .strict();

export const campusStatCreateSchema = z
  .object({
    value: z.string().trim().min(1, 'Value is required').max(32),
    label: z.string().trim().min(2, 'Label is required').max(80),
    description: z.string().trim().max(160).nullable().optional(),
    isVisible: z.boolean().default(true),
    sortOrder: z.number().int().min(0).max(1000).default(0),
  })
  .strict();

export const campusStatUpdateSchema = campusStatCreateSchema.partial().strict();

export const campusStatBatchItemSchema = z
  .object({
    id: z.string().trim().min(1).optional(),
    value: z.string().trim().min(1, 'Value is required').max(32),
    label: z.string().trim().min(2, 'Label is required').max(80),
    description: z.string().trim().max(160).nullable().optional(),
    isVisible: z.boolean(),
    sortOrder: z.number().int().min(0).max(1000),
  })
  .strict();

export const campusStatsBatchSchema = z
  .object({
    stats: z.array(campusStatBatchItemSchema).max(12, 'At most 12 campus stats are allowed'),
  })
  .strict();

export type SiteSettingsUpdateInput = z.infer<typeof siteSettingsUpdateSchema>;
export type CampusStatCreateInput = z.infer<typeof campusStatCreateSchema>;
export type CampusStatUpdateInput = z.infer<typeof campusStatUpdateSchema>;
export type CampusStatsBatchInput = z.infer<typeof campusStatsBatchSchema>;
