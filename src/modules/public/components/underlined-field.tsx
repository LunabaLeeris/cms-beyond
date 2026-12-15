'use client';

import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

const BASE_UNDERLINE_CLASS =
  'w-full border-0 border-b border-white/45 bg-transparent pb-2.5 pt-2 text-[15px] text-white placeholder:text-white/70 transition-colors focus:border-[#2ED45A] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60';

export interface UnderlinedSelectProps {
  id: string;
  label: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
  disabled?: boolean;
  error?: string;
}

export function UnderlinedSelect({
  id,
  label,
  value,
  options,
  onChange,
  disabled,
  error,
}: UnderlinedSelectProps) {
  return (
    <div className="w-full">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            BASE_UNDERLINE_CLASS,
            'cursor-pointer appearance-none pr-8 font-medium',
            error && 'border-rose-400 focus:border-rose-400',
          )}
        >
          {options.map((opt) => (
            <option key={opt} value={opt} className="bg-[#040A38] text-white">
              {opt}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-1/2 h-4 w-4 -translate-y-1/2 text-white/80"
        />
      </div>
      {error ? (
        <p role="alert" className="mt-1.5 text-xs font-medium text-rose-300">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export interface UnderlinedInputProps {
  id: string;
  label: string;
  type?: 'text' | 'email';
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  autoComplete?: string;
  error?: string;
}

export function UnderlinedInput({
  id,
  label,
  type = 'text',
  value,
  placeholder,
  onChange,
  disabled,
  autoComplete,
  error,
}: UnderlinedInputProps) {
  return (
    <div className="w-full">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete={autoComplete}
        aria-invalid={Boolean(error)}
        onChange={(e) => onChange(e.target.value)}
        className={cn(BASE_UNDERLINE_CLASS, error && 'border-rose-400 focus:border-rose-400')}
      />
      {error ? (
        <p role="alert" className="mt-1.5 text-xs font-medium text-rose-300">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export interface UnderlinedTextareaProps {
  id: string;
  label: string;
  value: string;
  placeholder: string;
  rows?: number;
  onChange: (value: string) => void;
  disabled?: boolean;
  error?: string;
}

export function UnderlinedTextarea({
  id,
  label,
  value,
  placeholder,
  rows = 4,
  onChange,
  disabled,
  error,
}: UnderlinedTextareaProps) {
  return (
    <div className="w-full">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <textarea
        id={id}
        rows={rows}
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        aria-invalid={Boolean(error)}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          BASE_UNDERLINE_CLASS,
          'resize-y leading-relaxed',
          error && 'border-rose-400 focus:border-rose-400',
        )}
      />
      {error ? (
        <p role="alert" className="mt-1.5 text-xs font-medium text-rose-300">
          {error}
        </p>
      ) : null}
    </div>
  );
}
