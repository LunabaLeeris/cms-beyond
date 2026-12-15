import { z } from 'zod';

export const loginInputSchema = z
  .object({
    email: z.string().trim().toLowerCase().email('Enter a valid email address').max(160),
    password: z.string().min(1, 'Password is required').max(128),
  })
  .strict();

export type LoginInput = z.infer<typeof loginInputSchema>;
