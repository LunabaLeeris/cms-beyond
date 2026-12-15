import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors',
  {
    variants: {
      variant: {
        default: 'border-[#040A38] bg-[#040A38] text-white',
        secondary: 'border-[#E2E8F0] bg-[#F4F6FA] text-[#040A38]',
        outline: 'border-[#CBD5E1] bg-white text-[#4B5563]',
        success: 'border-[#2ED45A]/30 bg-[#ECFDF5] text-[#14532D]',
        warning: 'border-[#F59E0B]/30 bg-[#FEF3C7] text-[#92400E]',
        danger: 'border-[#EF4444]/30 bg-[#FEE2E2] text-[#991B1B]',
      },
    },
    defaultVariants: {
      variant: 'secondary',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
