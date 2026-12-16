'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, CheckCircle2, RotateCcw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { DashboardSectionStatusDTO } from '@/modules/admin/dal';
import { CmsPanelCard, CmsSwitch } from './cms-primitives';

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
    <CmsPanelCard
      title="Landing Sections"
      ariaLabel="Landing Page Sections"
      action={
        isDirty ? (
          <Badge variant="warning">Unsaved</Badge>
        ) : (
          <Link
            href="/admin/sections"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#14532D] transition-colors hover:text-[#040A38]"
          >
            Reorder
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )
      }
      bodyClassName="flex flex-col gap-3.5 pt-3"
    >
      {feedback ? (
        <p
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={cn(
            'flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium',
            feedback.type === 'error'
              ? 'border-[#FCA5A5] bg-[#FEE2E2] text-[#991B1B]'
              : 'border-[#A7F3D0] bg-[#ECFDF5] text-[#14532D]',
          )}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#14532D]" />
          ) : null}
          <span>{feedback.text}</span>
        </p>
      ) : null}

      <ul className="divide-y divide-[#F1F5F9]">
        {sections.map((section, idx) => (
          <li
            key={section.key}
            className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
          >
            <span
              className={cn(
                'text-[13px] font-medium',
                section.isVisible ? 'text-[#040A38]' : 'text-[#64748B]',
              )}
            >
              {idx + 1}. {section.label}
            </span>
            <CmsSwitch
              checked={section.isVisible}
              ariaLabel={`Toggle ${section.label} visibility`}
              disabled={isSaving}
              onToggle={() => handleToggle(section.key)}
            />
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
    </CmsPanelCard>
  );
}
