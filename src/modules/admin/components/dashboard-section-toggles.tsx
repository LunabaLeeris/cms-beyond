'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, CheckCircle2, RotateCcw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { DashboardSectionStatusDTO } from '@/modules/admin/dal';

export interface DashboardSectionTogglesProps {
  initialSections: DashboardSectionStatusDTO[];
}

export function DashboardSectionToggles({ initialSections }: DashboardSectionTogglesProps) {
  const router = useRouter();
  const [sections, setSections] = React.useState<DashboardSectionStatusDTO[]>(initialSections);
  const [savedSnapshot, setSavedSnapshot] =
    React.useState<DashboardSectionStatusDTO[]>(initialSections);
  const [isSaving, setIsSaving] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  React.useEffect(() => {
    setSections(initialSections);
    setSavedSnapshot(initialSections);
  }, [initialSections]);

  const isDirty = sections.some((item, idx) => item.isVisible !== savedSnapshot[idx]?.isVisible);

  function handleToggle(key: string) {
    setFeedback(null);
    setSections((prev) =>
      prev.map((item) => (item.key === key ? { ...item, isVisible: !item.isVisible } : item)),
    );
  }

  function handleReset() {
    setSections(savedSnapshot);
    setFeedback(null);
  }

  async function handleSave() {
    setIsSaving(true);
    setFeedback(null);

    try {
      const response = await fetch('/api/v1/admin/sections', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sections: sections.map((item) => ({
            key: item.key,
            isVisible: item.isVisible,
            sortOrder: item.sortOrder,
          })),
        }),
      });

      const payload = (await response.json().catch(() => null)) as
        | { sections?: DashboardSectionStatusDTO[]; error?: { message?: string } }
        | null;

      if (!response.ok) {
        throw new Error(payload?.error?.message ?? 'Failed to save section visibility');
      }

      const nextSections = payload?.sections
        ? payload.sections.map((s) => ({
            key: s.key,
            label: s.label,
            isVisible: s.isVisible,
            sortOrder: s.sortOrder,
          }))
        : sections;

      setSections(nextSections);
      setSavedSnapshot(nextSections);
      setFeedback({ type: 'success', text: 'Section visibility saved.' });
      router.refresh();
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Unable to save section visibility.',
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section
      aria-label="Landing Page Sections"
      className="flex flex-col gap-3.5 rounded-xl border border-zinc-300 bg-white p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[15px] font-bold text-zinc-900">Landing Page Sections</h2>
        {isDirty ? (
          <Badge variant="outline" className="border-zinc-500 text-[11px] text-zinc-700">
            Unsaved
          </Badge>
        ) : null}
      </div>

      {feedback ? (
        <p
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className="flex items-center gap-1.5 rounded-md border border-zinc-400 bg-zinc-50 px-3 py-2 text-xs text-zinc-900"
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-zinc-900" />
          ) : null}
          <span>{feedback.text}</span>
        </p>
      ) : null}

      <ul className="divide-y divide-zinc-200">
        {sections.map((section, idx) => (
          <li
            key={section.key}
            className="flex items-center justify-between gap-3 py-2.5 first:pt-0"
          >
            <span
              className={cn(
                'text-[13px] font-medium',
                section.isVisible ? 'text-zinc-900' : 'text-zinc-500',
              )}
            >
              {idx + 1}. {section.label}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={section.isVisible}
              aria-label={`Toggle ${section.label} visibility`}
              disabled={isSaving}
              onClick={() => handleToggle(section.key)}
              className={cn(
                'inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60',
                section.isVisible
                  ? 'justify-end bg-zinc-900'
                  : 'justify-start border border-zinc-400 bg-zinc-200',
              )}
            >
              <span className="h-4 w-4 rounded-full bg-white" />
            </button>
          </li>
        ))}
      </ul>

      {isDirty ? (
        <div className="flex items-center gap-2 pt-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleReset}
            disabled={isSaving}
            className="h-9"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleSave}
            disabled={isSaving}
            className="h-9 flex-1"
          >
            {isSaving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      ) : null}

      <Link
        href="/admin/sections"
        className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-md border border-zinc-500 bg-white px-4 text-sm font-semibold text-zinc-900 hover:bg-zinc-50"
      >
        Manage Sections
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </section>
  );
}
