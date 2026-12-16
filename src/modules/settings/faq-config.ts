import { z } from 'zod';

export const faqItemSchema = z
  .object({
    id: z.string().trim().min(1).max(64),
    category: z.string().trim().min(2, 'Category is required').max(80),
    question: z.string().trim().min(4, 'Question is required').max(260),
    answer: z.string().trim().min(4, 'Answer is required').max(1200),
  })
  .strict();

export const faqItemsSchema = z
  .array(faqItemSchema)
  .max(24, 'At most 24 FAQ items are allowed');

export type FaqItem = z.infer<typeof faqItemSchema>;

export const DEFAULT_FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-prior-experience',
    category: 'ADMISSIONS & COHORTS',
    question: 'Does my child need prior coding or robotics experience to join a cohort?',
    answer:
      'Not at all. Every age-grouped studio starts from first principles with live guidance from practicing engineers. Complete beginners and curious tinkerers alike build working circuits, code, and robotics capstones at their own pace.',
  },
  {
    id: 'faq-age-groups',
    category: 'ADMISSIONS & COHORTS',
    question: 'How are students grouped across ages 8–18?',
    answer:
      'Learners join one of three dedicated tracks—Ages 8–11, Ages 11–14, or Ages 14–18—so projects, tools, and mentor pacing fit their exact developmental stage.',
  },
  {
    id: 'faq-fellowships',
    category: 'ADMISSIONS & COHORTS',
    question: 'Are need-based scholarships or community fellowships available?',
    answer:
      'Yes. Our Community Computing Fellowships cover full studio tuition and take-home hardware kits for motivated learners regardless of family financial background.',
  },
  {
    id: 'faq-youth-safe',
    category: 'SAFETY & STUDIO FORMAT',
    question: 'What does "youth-safe with zero student tracking cookies" mean?',
    answer:
      'We never sell data, run ad trackers, or collect personal accounts from minors on our website. All admissions and cohort inquiries happen directly with parents and guardians.',
  },
  {
    id: 'faq-mentor-ratio',
    category: 'SAFETY & STUDIO FORMAT',
    question: 'What is the mentor-to-student ratio inside weekend studios?',
    answer:
      'Every studio is capped at a 12:1 mentor-to-student ratio (and 10:1 in our Robotics Lab) so every learner receives direct hands-on debugging help and feedback.',
  },
];

/**
 * Safely parses persisted FAQ JSON from SiteSettings.
 * Returns starter FAQs only when unset (null/undefined); preserves intentional empty arrays.
 */
export function parseFaqItems(raw: unknown): FaqItem[] {
  if (raw === null || raw === undefined) {
    return DEFAULT_FAQ_ITEMS;
  }
  const parsed = faqItemsSchema.safeParse(raw);
  if (parsed.success) {
    return parsed.data;
  }
  return DEFAULT_FAQ_ITEMS;
}
