import { z } from 'zod';

export const STAFF_ROLES = ['ADMIN', 'EDITOR'] as const;

export const staffCreateSchema = z
  .object({
    name: z.string().trim().min(2, 'Full name is required').max(100),
    email: z.string().trim().toLowerCase().email('Valid email is required').max(160),
    role: z.enum(STAFF_ROLES).default('EDITOR'),
    password: z
      .string()
      .min(12, 'Password must be at least 12 characters')
      .max(128, 'Password is too long'),
  })
  .strict();

export const staffUpdateSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    role: z.enum(STAFF_ROLES).optional(),
    isActive: z.boolean().optional(),
  })
  .strict();

export type StaffRoleValue = (typeof STAFF_ROLES)[number];
export type StaffCreateInput = z.infer<typeof staffCreateSchema>;
export type StaffUpdateInput = z.infer<typeof staffUpdateSchema>;
