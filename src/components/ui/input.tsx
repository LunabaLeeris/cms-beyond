import * as React from 'react';
import { cn } from '@/lib/utils';

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      ref={ref}
      className={cn(
        'flex h-10 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm text-[#040A38] placeholder:text-slate-400 transition-colors focus-visible:border-[#040A38] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#040A38]/20 disabled:cursor-not-allowed disabled:bg-[#F4F6FA] disabled:opacity-60',
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = 'Input';
