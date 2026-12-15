import { z } from 'zod';

export const ANALYTICS_EVENT_TYPES = ['PAGE_VIEW', 'CONTENT_CLICK', 'TIME_ON_PAGE'] as const;
export const ANALYTICS_CONTENT_TYPES = ['LANDING', 'PROGRAM', 'NEWS'] as const;
export const ANALYTICS_DEVICE_TYPES = ['DESKTOP', 'MOBILE', 'TABLET'] as const;

export const analyticsEventInputSchema = z
  .object({
    eventType: z.enum(ANALYTICS_EVENT_TYPES),
    path: z
      .string()
      .trim()
      .min(1)
      .max(240)
      .regex(/^\/[a-zA-Z0-9/_-]*$/, 'Path must be a clean relative route starting with /'),
    contentType: z.enum(ANALYTICS_CONTENT_TYPES).default('LANDING'),
    contentSlug: z
      .string()
      .trim()
      .max(96)
      .regex(/^[a-z0-9-]+$/, 'Invalid content slug')
      .nullable()
      .optional(),
    durationSec: z.number().int().min(0).max(1800).nullable().optional(),
    deviceType: z.enum(ANALYTICS_DEVICE_TYPES).default('DESKTOP'),
  })
  .strict()
  .refine(
    (data) => (data.eventType === 'TIME_ON_PAGE' ? typeof data.durationSec === 'number' : true),
    {
      message: 'durationSec is required for TIME_ON_PAGE events',
      path: ['durationSec'],
    },
  );

export type AnalyticsEventInput = z.infer<typeof analyticsEventInputSchema>;
