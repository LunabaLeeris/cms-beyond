import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#040A38] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'bg-[#040A38] text-white hover:bg-[#0B1554]',
        signal: 'rounded-full bg-[#2ED45A] font-bold text-[#040A38] hover:bg-[#25BA4D]',
        secondary: 'bg-[#F4F6FA] text-[#040A38] hover:bg-[#E2E8F0]',
        outline: 'border border-[#CBD5E1] bg-white text-[#040A38] hover:bg-[#F4F6FA]',
        ghost: 'text-[#4B5563] hover:bg-[#F4F6FA] hover:text-[#040A38]',
        destructive:
          'border border-[#FCA5A5] bg-[#FEE2E2] text-[#991B1B] hover:bg-[#FECACA]',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-8 rounded-lg px-3 text-xs',
        lg: 'h-11 rounded-lg px-6',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button ref={ref} className={cn(buttonVariants({ variant, size, className }))} {...props} />
  ),
);
Button.displayName = 'Button';

export { buttonVariants };
