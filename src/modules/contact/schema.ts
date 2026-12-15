import { z } from 'zod';

export const CONTACT_TOPICS = [
  'Admissions & Cohorts',
  'Upcoming Open House',
  'Community Fellowships',
  'General Question',
] as const;

export type ContactTopic = (typeof CONTACT_TOPICS)[number];

export const contactInquirySchema = z
  .object({
    topic: z.enum(CONTACT_TOPICS, {
      message: 'Please select a valid inquiry topic.',
    }),
    email: z
      .string()
      .trim()
      .min(3, 'Please enter your email address.')
      .max(160, 'Email address must be 160 characters or fewer.')
      .email('Please enter a valid email address.'),
    fullName: z
      .string()
      .trim()
      .min(2, 'Please enter your full name.')
      .max(100, 'Full name must be 100 characters or fewer.'),
    message: z
      .string()
      .trim()
      .min(10, 'Please enter a message of at least 10 characters.')
      .max(2000, 'Message must be 2,000 characters or fewer.'),
    adultConsent: z
      .boolean()
      .refine((val) => val === true, {
        message: 'Please confirm you are an adult (18+) and accept the privacy notice.',
      }),
  })
  .strict();

export type ContactInquiryInput = z.infer<typeof contactInquirySchema>;
