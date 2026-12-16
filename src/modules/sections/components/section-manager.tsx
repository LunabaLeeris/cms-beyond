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
import { CmsSwitch } from '@/modules/admin/components/cms-primitives';
import type { PublicLandingDataDTO } from '@/modules/public/dal';
import type { AdminLandingSectionDTO } from '@/modules/sections/dal';

export interface SectionManagerProps {
  initialSections: AdminLandingSectionDTO[];
  initialLandingData?: PublicLandingDataDTO;
}

interface DropIndicator {
  index: number;
  position: 'above' | 'below';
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
  const [draggingKey, setDraggingKey] = React.useState<string | null>(null);
  const [dropIndicator, setDropIndicator] = React.useState<DropIndicator | null>(null);
  const [statusMessage, setStatusMessage] = React.useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const rowRefs = React.useRef<Record<string, HTMLDivElement | null>>({});

  const visibleCount = sections.filter((s) => s.isVisible).length;
  const isDirty = JSON.stringify(sections) !== JSON.stringify(savedSnapshot);

  function reorderByIndices(fromIndex: number, toIndex: number) {
    if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;

    setSections((prev) => {
      if (fromIndex >= prev.length || toIndex >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      if (!moved) return prev;
      next.splice(toIndex, 0, moved);
      return next.map((item, idx) => ({ ...item, sortOrder: idx }));
    });
    setStatusMessage(null);
  }

  function moveSection(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= sections.length) return;
    reorderByIndices(index, targetIndex);
  }

  function handleDragStart(event: React.DragEvent<HTMLButtonElement>, key: string) {
    if (isSaving) {
      event.preventDefault();
      return;
    }

    setDraggingKey(key);
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', key);

    const rowEl = rowRefs.current[key];
    if (rowEl && typeof event.dataTransfer.setDragImage === 'function') {
      event.dataTransfer.setDragImage(rowEl, 28, 28);
    }
  }

  function handleRowDragOver(event: React.DragEvent<HTMLDivElement>, targetIndex: number) {
    if (!draggingKey) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';

    const rect = event.currentTarget.getBoundingClientRect();
    const midpoint = rect.top + rect.height / 2;
    const position: 'above' | 'below' = event.clientY < midpoint ? 'above' : 'below';

    setDropIndicator((prev) =>
      prev && prev.index === targetIndex && prev.position === position
        ? prev
        : { index: targetIndex, position },
    );
  }

  function handleRowDrop(event: React.DragEvent<HTMLDivElement>, targetIndex: number) {
    event.preventDefault();
    const sourceKey = draggingKey || event.dataTransfer.getData('text/plain');
    if (!sourceKey) {
      setDraggingKey(null);
      setDropIndicator(null);
      return;
    }

    const fromIndex = sections.findIndex((s) => s.key === sourceKey);
    if (fromIndex !== -1) {
      const rect = event.currentTarget.getBoundingClientRect();
      const position: 'above' | 'below' =
        dropIndicator && dropIndicator.index === targetIndex
          ? dropIndicator.position
          : event.clientY < rect.top + rect.height / 2
            ? 'above'
            : 'below';

      let insertIndex = position === 'below' ? targetIndex + 1 : targetIndex;
      if (fromIndex < insertIndex) {
        insertIndex -= 1;
      }
      insertIndex = Math.max(0, Math.min(sections.length - 1, insertIndex));
      reorderByIndices(fromIndex, insertIndex);
    }

    setDraggingKey(null);
    setDropIndicator(null);
  }

  function handleDragEnd() {
    setDraggingKey(null);
    setDropIndicator(null);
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
      {/* Top Control Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white px-5 py-3.5">
        <p className="text-[13px] text-[#4B5563]">
          Drag any section by the 6-dot handle (or use Up/Down) to reorder, toggle visibility, and
          save to publish live to <span className="font-mono font-semibold text-[#040A38]">/</span>.
        </p>
        <div className="flex items-center gap-2.5">
          {initialLandingData ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full bg-white"
              onClick={() => setPreviewOpen(true)}
            >
              <Eye className="h-3.5 w-3.5" />
              Preview Landing Page
            </Button>
          ) : null}
          <Badge variant="success" className="font-mono text-[11px]">
            {visibleCount} of {sections.length} Visible
          </Badge>
        </div>
      </div>

      {/* Save Feedback */}
      {statusMessage ? (
        <div
          role={statusMessage.type === 'error' ? 'alert' : 'status'}
          className={cn(
            'flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium',
            statusMessage.type === 'success'
              ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#14532D]'
              : 'border-[#FCA5A5] bg-[#FEE2E2] text-[#991B1B]',
          )}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#14532D]" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-[#991B1B]" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      ) : null}

      {/* Reorderable Section Rows */}
      <div className="flex flex-col gap-3">
        {sections.map((section, index) => {
          const isEditing = editingKey === section.key;
          const isDragging = draggingKey === section.key;
          const showDropAbove =
            dropIndicator?.index === index &&
            dropIndicator.position === 'above' &&
            draggingKey !== section.key;
          const showDropBelow =
            dropIndicator?.index === index &&
            dropIndicator.position === 'below' &&
            draggingKey !== section.key;

          return (
            <div
              key={section.key}
              className="relative"
              onDragOver={(e) => handleRowDragOver(e, index)}
              onDrop={(e) => handleRowDrop(e, index)}
            >
              {/* Notion-style Signal Green drop indicator (above) */}
              {showDropAbove ? (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-2 inset-x-1 z-10 flex items-center"
                >
                  <span className="h-2 w-2 rounded-full bg-[#2ED45A]" />
                  <span className="h-0.5 flex-1 rounded-full bg-[#2ED45A]" />
                </div>
              ) : null}

              <div
                ref={(el) => {
                  rowRefs.current[section.key] = el;
                }}
                data-section-row={section.key}
                className={cn(
                  'rounded-2xl border px-4 py-4 transition-all',
                  section.isVisible
                    ? 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] opacity-85',
                  isDragging && 'scale-[0.99] border-[#040A38]/40 opacity-45 shadow-inner',
                )}
              >
                <div className="flex flex-wrap items-center gap-4">
                  {/* 6-Dot Notion Drag Handle + Order Index */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      draggable={!isSaving}
                      onDragStart={(e) => handleDragStart(e, section.key)}
                      onDragEnd={handleDragEnd}
                      aria-label={`Drag to reorder ${section.label}`}
                      title="Drag to reorder"
                      disabled={isSaving}
                      className="inline-flex h-8 w-6 cursor-grab items-center justify-center rounded-md text-[#94A3B8] transition-colors hover:bg-[#F4F6FA] hover:text-[#040A38] active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <GripVertical className="h-4 w-4" />
                    </button>
                    <span
                      className={cn(
                        'flex h-7 w-7 items-center justify-center rounded-lg font-mono text-xs font-bold transition-colors',
                        section.isVisible
                          ? 'bg-[#040A38] text-white'
                          : 'bg-[#E2E8F0] text-[#64748B]',
                      )}
                    >
                      {index + 1}
                    </span>
                  </div>

                  {/* Details */}
                  <div className="min-w-[200px] flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[15px] font-bold tracking-tight text-[#040A38]">
                        {section.label}
                      </span>
                      {section.isVisible ? (
                        <Badge variant="success">Visible on /</Badge>
                      ) : (
                        <Badge variant="outline" className="bg-white text-[#64748B]">
                          Hidden
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#4B5563]">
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
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#040A38] transition-colors hover:border-[#CBD5E1] hover:bg-[#F4F6FA] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      aria-label={`Move ${section.label} down`}
                      disabled={index === sections.length - 1 || isSaving}
                      onClick={() => moveSection(index, 1)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#040A38] transition-colors hover:border-[#CBD5E1] hover:bg-[#F4F6FA] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>

                    <CmsSwitch
                      checked={section.isVisible}
                      ariaLabel={`Toggle ${section.label} visibility`}
                      disabled={isSaving}
                      onToggle={() => toggleVisibility(section.key)}
                    />

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setEditingKey(isEditing ? null : section.key)}
                      disabled={isSaving}
                      className="rounded-full bg-white"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      {isEditing ? 'Close' : 'Edit Copy'}
                    </Button>
                  </div>
                </div>

                {/* Inline Heading & Subtitle Editor */}
                {isEditing ? (
                  <div className="mt-4 grid gap-4 border-t border-[#E2E8F0] pt-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label
                        htmlFor={`heading-${section.key}`}
                        className="text-xs font-semibold text-[#040A38]"
                      >
                        Section Heading (Optional)
                      </Label>
                      <Input
                        id={`heading-${section.key}`}
                        value={section.heading ?? ''}
                        onChange={(e) => updateCopy(section.key, 'heading', e.target.value)}
                        placeholder="Custom section heading"
                        maxLength={140}
                        disabled={isSaving}
                        className="bg-white"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label
                        htmlFor={`subtitle-${section.key}`}
                        className="text-xs font-semibold text-[#040A38]"
                      >
                        Section Subtitle (Optional)
                      </Label>
                      <Input
                        id={`subtitle-${section.key}`}
                        value={section.subtitle ?? ''}
                        onChange={(e) => updateCopy(section.key, 'subtitle', e.target.value)}
                        placeholder="Short supporting description"
                        maxLength={320}
                        disabled={isSaving}
                        className="bg-white"
                      />
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Notion-style Signal Green drop indicator (below) */}
              {showDropBelow ? (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-2 inset-x-1 z-10 flex items-center"
                >
                  <span className="h-2 w-2 rounded-full bg-[#2ED45A]" />
                  <span className="h-0.5 flex-1 rounded-full bg-[#2ED45A]" />
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {/* Footer Save Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white px-5 py-3.5">
        <p className="text-xs font-medium text-[#4B5563]">
          {isDirty
            ? 'You have unsaved layout changes. Click Save Layout to publish.'
            : 'All landing page section changes are saved.'}
        </p>

        <div className="flex items-center gap-2.5">
          {isDirty ? (
            <Button
              type="button"
              variant="outline"
              onClick={handleReset}
              disabled={isSaving}
              className="rounded-full bg-white"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </Button>
          ) : null}
          <Button
            type="button"
            onClick={handleSave}
            disabled={isSaving || !isDirty}
            className="rounded-full"
          >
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
