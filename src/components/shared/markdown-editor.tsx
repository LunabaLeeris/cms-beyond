'use client';

import * as React from 'react';
import { SafeMarkdown } from '@/components/shared/safe-markdown';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

export interface MarkdownEditorProps {
  id: string;
  label?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  error?: string;
}

export function MarkdownEditor({
  id,
  label = 'Body (Safe Markdown)',
  value,
  onChange,
  placeholder = 'Write headings, bullet points, and links using Markdown...',
  disabled = false,
  error,
}: MarkdownEditorProps) {
  const [mode, setMode] = React.useState<'write' | 'preview'>('write');
  const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);

  function applyFormat(prefix: string, suffix = '', fallbackText = 'text') {
    const el = textareaRef.current;
    if (!el) {
      onChange(`${value}${prefix}${fallbackText}${suffix}`);
      return;
    }

    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.slice(start, end) || fallbackText;
    const next = `${value.slice(0, start)}${prefix}${selected}${suffix}${value.slice(end)}`;
    onChange(next);

    requestAnimationFrame(() => {
      el.focus();
      const cursorStart = start + prefix.length;
      el.setSelectionRange(cursorStart, cursorStart + selected.length);
    });
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id} className="text-xs font-semibold text-[#040A38]">
          {label}
        </Label>
        <div role="tablist" aria-label="Markdown editor mode" className="flex items-center gap-1">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'write'}
            onClick={() => setMode('write')}
            className={cn(
              'rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors',
              mode === 'write'
                ? 'border-[#040A38] bg-[#040A38] text-white'
                : 'border-[#CBD5E1] bg-white text-[#4B5563] hover:bg-[#F4F6FA] hover:text-[#040A38]',
            )}
          >
            Write
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'preview'}
            onClick={() => setMode('preview')}
            className={cn(
              'rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors',
              mode === 'preview'
                ? 'border-[#040A38] bg-[#040A38] text-white'
                : 'border-[#CBD5E1] bg-white text-[#4B5563] hover:bg-[#F4F6FA] hover:text-[#040A38]',
            )}
          >
            Preview
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#CBD5E1] bg-white focus-within:border-[#040A38] focus-within:ring-2 focus-within:ring-[#040A38]/15">
        {mode === 'write' ? (
          <>
            <div className="flex flex-wrap items-center gap-1.5 border-b border-[#E2E8F0] bg-[#F4F6FA] px-2.5 py-1.5">
              <button
                type="button"
                disabled={disabled}
                onClick={() => applyFormat('\n## ', '\n', 'Section Heading')}
                className="rounded-md border border-[#CBD5E1] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#040A38] hover:bg-slate-50 disabled:opacity-50"
              >
                H2
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={() => applyFormat('**', '**', 'bold text')}
                className="rounded-md border border-[#CBD5E1] bg-white px-2 py-0.5 text-[11px] font-bold text-[#040A38] hover:bg-slate-50 disabled:opacity-50"
              >
                B
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={() => applyFormat('*', '*', 'italic text')}
                className="rounded-md border border-[#CBD5E1] bg-white px-2 py-0.5 text-[11px] italic text-[#040A38] hover:bg-slate-50 disabled:opacity-50"
              >
                I
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={() => applyFormat('\n- ', '', 'List item')}
                className="rounded-md border border-[#CBD5E1] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#040A38] hover:bg-slate-50 disabled:opacity-50"
              >
                List
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={() => applyFormat('[', '](https://beyondai.edu)', 'Link text')}
                className="rounded-md border border-[#CBD5E1] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#040A38] hover:bg-slate-50 disabled:opacity-50"
              >
                Link
              </button>
              <span className="ml-auto font-mono text-[10px] text-[#4B5563]">Raw HTML escaped</span>
            </div>

            <Textarea
              ref={textareaRef}
              id={id}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={placeholder}
              disabled={disabled}
              rows={7}
              className="rounded-none border-0 font-mono text-xs focus-visible:ring-0"
            />
          </>
        ) : (
          <div className="min-h-[180px] p-4">
            {value.trim() ? (
              <SafeMarkdown content={value} />
            ) : (
              <p className="text-xs text-[#4B5563]">Nothing to preview yet.</p>
            )}
          </div>
        )}
      </div>

      {error ? <p className="text-xs font-medium text-[#991B1B]">{error}</p> : null}
    </div>
  );
}
