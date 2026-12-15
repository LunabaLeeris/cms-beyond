'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  GripVertical,
  Pencil,
  RotateCcw,
} from 'lucide-react';
import { ResponsivePreviewModal } from '@/components/shared/responsive-preview-modal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { LandingSectionsPreviewCanvas } from '@/modules/admin/components/cms-preview-renderers';
import type { PublicLandingDataDTO } from '@/modules/public/dal';
import type { AdminLandingSectionDTO } from '@/modules/sections/dal';

export interface SectionManagerProps {
  initialSections: AdminLandingSectionDTO[];
  initialLandingData?: PublicLandingDataDTO;
}

export function SectionManager({ initialSections, initialLandingData }: SectionManagerProps) {
  const router = useRouter();
  const [sections, setSections] = React.useState<AdminLandingSectionDTO[]>(() =>
    [...initialSections].sort((a, b) => a.sortOrder - b.sortOrder),
  );
  const [savedSnapshot, setSavedSnapshot] = React.useState<AdminLandingSectionDTO[]>(() =>
    [...initialSections].sort((a, b) => a.sortOrder - b.sortOrder),
  );
  const [editingKey, setEditingKey] = React.useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const [statusMessage, setStatusMessage] = React.useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const visibleCount = sections.filter((s) => s.isVisible).length;
  const isDirty = JSON.stringify(sections) !== JSON.stringify(savedSnapshot);

  function moveSection(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= sections.length) return;

    setSections((prev) => {
      const next = [...prev];
      const current = next[index]!;
      const target = next[targetIndex]!;
      next[index] = target;
      next[targetIndex] = current;
      return next.map((item, idx) => ({ ...item, sortOrder: idx }));
    });
    setStatusMessage(null);
  }

  function toggleVisibility(key: string) {
    setSections((prev) =>
      prev.map((item) => (item.key === key ? { ...item, isVisible: !item.isVisible } : item)),
    );
    setStatusMessage(null);
  }

  function updateCopy(key: string, field: 'heading' | 'subtitle', value: string) {
    setSections((prev) =>
      prev.map((item) => (item.key === key ? { ...item, [field]: value } : item)),
    );
    setStatusMessage(null);
  }

  function handleReset() {
    setSections(savedSnapshot);
    setEditingKey(null);
    setStatusMessage(null);
  }

  async function handleSave() {
    setIsSaving(true);
    setStatusMessage(null);

    try {
      const response = await fetch('/api/v1/admin/sections', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sections: sections.map((item, idx) => ({
            key: item.key,
            heading: item.heading?.trim() ? item.heading.trim() : null,
            subtitle: item.subtitle?.trim() ? item.subtitle.trim() : null,
            isVisible: item.isVisible,
            sortOrder: idx,
          })),
        }),
      });

      const payload = (await response.json().catch(() => null)) as
        | { sections?: AdminLandingSectionDTO[]; error?: { message?: string } }
        | null;

      if (!response.ok || !payload?.sections) {
        setStatusMessage({
          type: 'error',
          text: payload?.error?.message ?? 'Failed to save landing page layout.',
        });
        return;
      }

      setSections(payload.sections);
      setSavedSnapshot(payload.sections);
      setEditingKey(null);
      setStatusMessage({
        type: 'success',
        text: 'Landing page layout saved and published to /.',
      });
      router.refresh();
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Unable to reach the server. Please try again.',
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Notice Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-300 bg-zinc-100 px-4 py-3">
        <p className="text-[13px] text-zinc-600">
          Toggle any landing page section Visible/Hidden or reorder using Up/Down buttons. Saving
          updates the live public landing page immediately.
        </p>
        <div className="flex items-center gap-2">
          {initialLandingData ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="bg-white"
              onClick={() => setPreviewOpen(true)}
            >
              <Eye className="h-3.5 w-3.5" />
              Preview Landing Page
            </Button>
          ) : null}
          <Badge variant="outline" className="border-zinc-500 bg-white text-zinc-700">
            {visibleCount} of {sections.length} Visible
          </Badge>
        </div>
      </div>

      {/* Save Feedback */}
      {statusMessage ? (
        <div
          role={statusMessage.type === 'error' ? 'alert' : 'status'}
          className={cn(
            'flex items-center gap-2.5 rounded-lg border px-4 py-3 text-sm',
            statusMessage.type === 'success'
              ? 'border-zinc-400 bg-zinc-50 text-zinc-900'
              : 'border-zinc-600 bg-zinc-100 text-zinc-900',
          )}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-zinc-900" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-zinc-900" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      ) : null}

      {/* Section Rows */}
      <div className="flex flex-col gap-3">
        {sections.map((section, index) => {
          const isEditing = editingKey === section.key;
          return (
            <div
              key={section.key}
              className={cn(
                'rounded-xl border border-zinc-300 px-4 py-4 transition-colors',
                section.isVisible ? 'bg-white' : 'bg-zinc-100',
              )}
            >
              <div className="flex flex-wrap items-center gap-4">
                {/* Order Handle + Index */}
                <div className="flex items-center gap-2">
                  <GripVertical className="h-4 w-4 text-zinc-400" aria-hidden="true" />
                  <span
                    className={cn(
                      'flex h-7 w-7 items-center justify-center rounded-md text-xs font-bold',
                      section.isVisible
                        ? 'bg-zinc-900 text-white'
                        : 'bg-zinc-200 text-zinc-500',
                    )}
                  >
                    {index + 1}
                  </span>
                </div>

                {/* Details */}
                <div className="min-w-[200px] flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[15px] font-bold text-zinc-900">{section.label}</span>
                    {section.isVisible ? (
                      <Badge variant="secondary">Visible on /</Badge>
                    ) : (
                      <Badge variant="outline" className="border-zinc-500 bg-white text-zinc-600">
                        Hidden
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-zinc-500">
                    {section.heading
                      ? `Heading: "${section.heading}"${section.subtitle ? ` — ${section.subtitle}` : ''}`
                      : `Managed section (${section.key})`}
                  </p>
                </div>

                {/* Controls */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    aria-label={`Move ${section.label} up`}
                    disabled={index === 0 || isSaving}
                    onClick={() => moveSection(index, -1)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    aria-label={`Move ${section.label} down`}
                    disabled={index === sections.length - 1 || isSaving}
                    onClick={() => moveSection(index, 1)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={section.isVisible}
                    aria-label={`Toggle ${section.label} visibility`}
                    disabled={isSaving}
                    onClick={() => toggleVisibility(section.key)}
                    className={cn(
                      'inline-flex h-6 w-11 items-center rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-1',
                      section.isVisible
                        ? 'justify-end bg-zinc-900'
                        : 'justify-start border border-zinc-400 bg-zinc-200',
                    )}
                  >
                    <span className="h-5 w-5 rounded-full bg-white" />
                  </button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setEditingKey(isEditing ? null : section.key)}
                    disabled={isSaving}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    {isEditing ? 'Close' : 'Edit Copy'}
                  </Button>
                </div>
              </div>

              {/* Inline Heading & Subtitle Editor */}
              {isEditing ? (
                <div className="mt-4 grid gap-4 border-t border-zinc-200 pt-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor={`heading-${section.key}`} className="text-xs font-semibold">
                      Section Heading (Optional)
                    </Label>
                    <Input
                      id={`heading-${section.key}`}
                      value={section.heading ?? ''}
                      onChange={(e) => updateCopy(section.key, 'heading', e.target.value)}
                      placeholder="Custom section heading"
                      maxLength={140}
                      disabled={isSaving}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor={`subtitle-${section.key}`} className="text-xs font-semibold">
                      Section Subtitle (Optional)
                    </Label>
                    <Input
                      id={`subtitle-${section.key}`}
                      value={section.subtitle ?? ''}
                      onChange={(e) => updateCopy(section.key, 'subtitle', e.target.value)}
                      placeholder="Short supporting description"
                      maxLength={320}
                      disabled={isSaving}
                    />
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {/* Footer Save Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-4">
        <p className="text-xs text-zinc-500">
          {isDirty
            ? 'You have unsaved layout changes.'
            : 'All landing page section changes are saved.'}
        </p>

        <div className="flex items-center gap-2.5">
          {isDirty ? (
            <Button type="button" variant="outline" onClick={handleReset} disabled={isSaving}>
              <RotateCcw className="h-4 w-4" />
              Reset
            </Button>
          ) : null}
          <Button type="button" onClick={handleSave} disabled={isSaving || !isDirty}>
            {isSaving ? 'Saving Layout...' : 'Save Layout'}
          </Button>
        </div>
      </div>

      {initialLandingData ? (
        <ResponsivePreviewModal
          open={previewOpen}
          onClose={() => setPreviewOpen(false)}
          title="Landing Page Sections Layout Preview"
          subtitle="Reflects your live unsaved visibility toggles, section order, and custom headings"
        >
          {(viewport) => (
            <LandingSectionsPreviewCanvas
              draftSections={sections}
              landingData={initialLandingData}
              viewport={viewport}
            />
          )}
        </ResponsivePreviewModal>
      ) : null}
    </div>
  );
}
