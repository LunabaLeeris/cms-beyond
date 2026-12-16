'use client';

import * as React from 'react';
import { ArrowDown, ArrowUp, Eye, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { FaqItem } from '@/modules/settings/faq-config';

const SUGGESTED_CATEGORIES = [
  'ADMISSIONS & COHORTS',
  'SAFETY & STUDIO FORMAT',
  'CURRICULUM & HARDWARE KITS',
  'FELLOWSHIPS & TUITION',
] as const;

export interface FaqEditorPanelProps {
  items: FaqItem[];
  disabled?: boolean;
  onChange: (nextItems: FaqItem[]) => void;
  onOpenPreview: () => void;
}

export function FaqEditorPanel({
  items,
  disabled = false,
  onChange,
  onOpenPreview,
}: FaqEditorPanelProps) {
  function handleAdd() {
    if (items.length >= 24) return;
    const lastCategory = items[items.length - 1]?.category ?? 'ADMISSIONS & COHORTS';
    onChange([
      ...items,
      {
        id: `faq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        category: lastCategory,
        question: '',
        answer: '',
      },
    ]);
  }

  function handleUpdate(id: string, field: 'category' | 'question' | 'answer', value: string) {
    onChange(items.map((item) => (item.id === id ? { ...item, [field]: value } : item)));
  }

  function handleMove(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const current = next[index]!;
    next[index] = next[target]!;
    next[target] = current;
    onChange(next);
  }

  function handleDelete(id: string) {
    onChange(items.filter((item) => item.id !== id));
  }

  return (
    <div className="flex flex-col gap-5 rounded-xl border border-zinc-300 bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-zinc-900">4. Frequently Asked Questions (FAQ)</h2>
          <p className="text-xs text-zinc-500">
            Group questions by category (e.g. Admissions &amp; Cohorts, Safety &amp; Studio Format).
            Shown right above &ldquo;Let&apos;s Chat!&rdquo; when the FAQ section is enabled in
            Landing Sections.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenPreview}
            className="bg-white"
          >
            <Eye className="h-3.5 w-3.5" />
            Preview FAQ
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAdd}
            disabled={disabled || items.length >= 24}
          >
            <Plus className="h-4 w-4" />
            Add Question
          </Button>
        </div>
      </div>

      <datalist id="faq-category-suggestions">
        {SUGGESTED_CATEGORIES.map((cat) => (
          <option key={cat} value={cat} />
        ))}
      </datalist>

      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-zinc-300 bg-zinc-50 p-8 text-center text-sm text-zinc-500">
          No FAQ items configured yet. Click &ldquo;Add Question&rdquo; to create one.
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {items.map((item, idx) => (
            <div
              key={item.id}
              className="flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-[#F4F6FA] p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-[220px] flex-1 flex-col gap-1">
                  <Label htmlFor={`faq-cat-${item.id}`} className="text-[11px] text-[#4B5563]">
                    Category Group #{idx + 1}
                  </Label>
                  <Input
                    id={`faq-cat-${item.id}`}
                    list="faq-category-suggestions"
                    aria-label={`FAQ ${idx + 1} category`}
                    value={item.category}
                    onChange={(e) => handleUpdate(item.id, 'category', e.target.value)}
                    placeholder="ADMISSIONS & COHORTS"
                    className="h-9 bg-white text-xs font-semibold uppercase tracking-wide"
                    disabled={disabled}
                  />
                </div>

                <div className="flex items-center gap-1.5 self-end">
                  <button
                    type="button"
                    aria-label={`Move FAQ ${idx + 1} up`}
                    disabled={idx === 0 || disabled}
                    onClick={() => handleMove(idx, -1)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#040A38] hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move FAQ ${idx + 1} down`}
                    disabled={idx === items.length - 1 || disabled}
                    onClick={() => handleMove(idx, 1)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#040A38] hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-label={`Delete FAQ ${idx + 1}`}
                    onClick={() => handleDelete(item.id)}
                    disabled={disabled}
                    className="bg-white"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </Button>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <Label htmlFor={`faq-q-${item.id}`} className="text-[11px] text-[#4B5563]">
                  Question
                </Label>
                <Input
                  id={`faq-q-${item.id}`}
                  aria-label={`FAQ ${idx + 1} question`}
                  value={item.question}
                  onChange={(e) => handleUpdate(item.id, 'question', e.target.value)}
                  placeholder="Does my child need prior coding experience?"
                  className="bg-white text-sm font-medium"
                  disabled={disabled}
                />
              </div>

              <div className="flex flex-col gap-1">
                <Label htmlFor={`faq-a-${item.id}`} className="text-[11px] text-[#4B5563]">
                  Answer
                </Label>
                <Textarea
                  id={`faq-a-${item.id}`}
                  aria-label={`FAQ ${idx + 1} answer`}
                  rows={3}
                  value={item.answer}
                  onChange={(e) => handleUpdate(item.id, 'answer', e.target.value)}
                  placeholder="Write a clear, helpful response for families..."
                  className="bg-white text-sm"
                  disabled={disabled}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
