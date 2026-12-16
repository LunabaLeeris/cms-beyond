'use client';

import * as React from 'react';
import {
  AlertTriangle,
  CornerDownRight,
  Eye,
  GripVertical,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { CmsModal } from '@/modules/admin/components/cms-modal';
import type { FaqItem } from '@/modules/settings/faq-config';

const SUGGESTED_CATEGORIES = [
  'ADMISSIONS & COHORTS',
  'SAFETY & STUDIO FORMAT',
  'CURRICULUM & HARDWARE KITS',
  'FELLOWSHIPS & TUITION',
] as const;

export interface FaqEditorPanelProps {
  items: FaqItem[];
  savedItems?: FaqItem[];
  disabled?: boolean;
  onChange: (nextItems: FaqItem[]) => void;
  onOpenPreview: () => void;
}

type ModalState =
  | { mode: 'add'; insertAfterIndex: number | null }
  | { mode: 'edit'; itemId: string }
  | null;

interface DraftFaqForm {
  category: string;
  question: string;
  answer: string;
}

export function FaqEditorPanel({
  items,
  savedItems = [],
  disabled = false,
  onChange,
  onOpenPreview,
}: FaqEditorPanelProps) {
  // Drag-and-drop state (Notion-style 6-dot handle)
  const [draggedId, setDraggedId] = React.useState<string | null>(null);
  const [dropTarget, setDropTarget] = React.useState<{
    id: string;
    position: 'above' | 'below';
  } | null>(null);
  const rowRefs = React.useRef<Record<string, HTMLDivElement | null>>({});

  // Add / Details modal state
  const [modalState, setModalState] = React.useState<ModalState>(null);
  const [draft, setDraft] = React.useState<DraftFaqForm>({
    category: 'ADMISSIONS & COHORTS',
    question: '',
    answer: '',
  });
  const [modalError, setModalError] = React.useState<string | null>(null);

  // Track saved questions deleted in the current unsaved session
  const deletedSavedItems = React.useMemo(
    () => savedItems.filter((saved) => !items.some((curr) => curr.id === saved.id)),
    [savedItems, items],
  );

  // Also collect existing categories for quick-pick chips in the modal
  const categoryOptions = React.useMemo(() => {
    const seen = new Set<string>(SUGGESTED_CATEGORIES);
    for (const item of items) {
      const normalized = item.category.trim().toUpperCase();
      if (normalized) seen.add(normalized);
    }
    return Array.from(seen);
  }, [items]);

  function openAddModal(insertAfterIndex: number | null) {
    if (items.length >= 24 || disabled) return;
    const referenceItem =
      insertAfterIndex !== null ? items[insertAfterIndex] : items[items.length - 1];
    setDraft({
      category: referenceItem?.category || 'ADMISSIONS & COHORTS',
      question: '',
      answer: '',
    });
    setModalError(null);
    setModalState({ mode: 'add', insertAfterIndex });
  }

  function openDetailsModal(item: FaqItem) {
    setDraft({
      category: item.category,
      question: item.question,
      answer: item.answer,
    });
    setModalError(null);
    setModalState({ mode: 'edit', itemId: item.id });
  }

  function closeModal() {
    setModalState(null);
    setModalError(null);
  }

  function handleModalSubmit(event: React.FormEvent) {
    event.preventDefault();
    const category = draft.category.trim();
    const question = draft.question.trim();
    const answer = draft.answer.trim();

    if (category.length < 2) {
      setModalError('Category group must be at least 2 characters.');
      return;
    }
    if (question.length < 5) {
      setModalError('Question must be at least 5 characters.');
      return;
    }
    if (answer.length < 10) {
      setModalError('Answer must be at least 10 characters.');
      return;
    }

    if (modalState?.mode === 'add') {
      const created: FaqItem = {
        id: `faq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        category,
        question,
        answer,
      };
      if (modalState.insertAfterIndex !== null) {
        const next = [...items];
        next.splice(modalState.insertAfterIndex + 1, 0, created);
        onChange(next);
      } else {
        onChange([...items, created]);
      }
      closeModal();
      return;
    }

    if (modalState?.mode === 'edit') {
      onChange(
        items.map((item) =>
          item.id === modalState.itemId ? { ...item, category, question, answer } : item,
        ),
      );
      closeModal();
    }
  }

  function handleDelete(id: string) {
    if (disabled) return;
    onChange(items.filter((item) => item.id !== id));
    if (modalState?.mode === 'edit' && modalState.itemId === id) {
      closeModal();
    }
  }

  function handleRestoreDeleted() {
    if (disabled || deletedSavedItems.length === 0) return;
    const restored = [...items];
    for (const deleted of deletedSavedItems) {
      if (!restored.some((item) => item.id === deleted.id)) {
        restored.push(deleted);
      }
    }
    onChange(restored.slice(0, 24));
  }

  function reorderByDrag(sourceId: string, targetId: string, position: 'above' | 'below') {
    if (sourceId === targetId) return;
    const sourceIndex = items.findIndex((item) => item.id === sourceId);
    if (sourceIndex === -1) return;

    const next = [...items];
    const [moved] = next.splice(sourceIndex, 1);
    if (!moved) return;

    const targetIndex = next.findIndex((item) => item.id === targetId);
    if (targetIndex === -1) return;

    const insertAt = position === 'above' ? targetIndex : targetIndex + 1;
    next.splice(insertAt, 0, moved);
    onChange(next);
  }

  function handleHandleDragStart(e: React.DragEvent<HTMLButtonElement>, id: string) {
    if (disabled) {
      e.preventDefault();
      return;
    }
    setDraggedId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);

    const rowEl = rowRefs.current[id];
    if (rowEl && typeof e.dataTransfer.setDragImage === 'function') {
      e.dataTransfer.setDragImage(rowEl, 24, 24);
    }
  }

  function handleRowDragOver(e: React.DragEvent<HTMLDivElement>, targetId: string) {
    if (!draggedId || draggedId === targetId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';

    const rect = e.currentTarget.getBoundingClientRect();
    const midpoint = rect.top + rect.height / 2;
    const position: 'above' | 'below' = e.clientY < midpoint ? 'above' : 'below';

    if (dropTarget?.id !== targetId || dropTarget.position !== position) {
      setDropTarget({ id: targetId, position });
    }
  }

  function handleRowDrop(e: React.DragEvent<HTMLDivElement>, targetId: string) {
    e.preventDefault();
    const sourceId = draggedId || e.dataTransfer.getData('text/plain');
    const position = dropTarget?.id === targetId ? dropTarget.position : 'below';
    if (sourceId && sourceId !== targetId) {
      reorderByDrag(sourceId, targetId, position);
    }
    setDraggedId(null);
    setDropTarget(null);
  }

  function handleDragEnd() {
    setDraggedId(null);
    setDropTarget(null);
  }

  const deletedCount = deletedSavedItems.length;
  const deletedLabel =
    deletedCount === 1 ? '1 deleted question' : `${deletedCount} deleted questions`;

  const editingIndex =
    modalState?.mode === 'edit' ? items.findIndex((i) => i.id === modalState.itemId) : -1;

  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold tracking-tight text-[#040A38]">
            4. Frequently Asked Questions (FAQ)
          </h2>
          <p className="mt-0.5 text-xs text-[#4B5563]">
            Drag the 6-dot handle to reorder questions, click{' '}
            <strong className="text-[#040A38]">Details</strong> to view or edit full copy, or insert
            new questions directly below any row.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenPreview}
            className="h-9 rounded-full border-[#CBD5E1] bg-white px-4 text-xs font-semibold text-[#040A38] hover:border-[#040A38] hover:bg-[#F4F6FA]"
          >
            <Eye className="h-3.5 w-3.5" />
            Preview FAQ
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => openAddModal(null)}
            disabled={disabled || items.length >= 24}
            className="h-9 rounded-full bg-[#040A38] px-4 text-xs font-semibold text-white hover:bg-[#0B1554]"
          >
            <Plus className="h-4 w-4" />
            Add Question
          </Button>
        </div>
      </div>

      {/* Pending Deleted Questions Flag */}
      {deletedCount > 0 ? (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FDE68A] bg-[#FEF3C7] px-4 py-2.5 text-xs font-medium text-[#92400E]"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#D97706]" />
            <span>
              <strong className="font-bold">{deletedLabel}</strong> pending save &mdash; click{' '}
              <strong>Save &amp; Publish Live</strong> below to permanently remove{' '}
              {deletedCount === 1 ? 'it' : 'them'}.
            </span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={disabled}
            onClick={handleRestoreDeleted}
            className="h-7 rounded-full border-[#F59E0B]/50 bg-white px-3 text-[11px] font-semibold text-[#92400E] hover:bg-[#FFFBEB]"
          >
            <RotateCcw className="h-3 w-3" />
            Restore {deletedCount === 1 ? 'Question' : 'All'}
          </Button>
        </div>
      ) : null}

      {/* Compact Draggable Rows */}
      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-10 text-center">
          <p className="text-sm font-bold text-[#040A38]">No FAQ items configured yet.</p>
          <p className="mt-1 text-xs text-[#4B5563]">
            Click &ldquo;Add Question&rdquo; to create your first family FAQ item.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {items.map((item, idx) => {
            const isBeingDragged = draggedId === item.id;
            const showDropAbove = dropTarget?.id === item.id && dropTarget.position === 'above';
            const showDropBelow = dropTarget?.id === item.id && dropTarget.position === 'below';

            return (
              <div
                key={item.id}
                ref={(el) => {
                  rowRefs.current[item.id] = el;
                }}
                onDragOver={(e) => handleRowDragOver(e, item.id)}
                onDrop={(e) => handleRowDrop(e, item.id)}
                className={cn(
                  'relative flex flex-wrap items-center gap-3 rounded-xl border px-3 py-2.5 transition-all sm:flex-nowrap',
                  isBeingDragged
                    ? 'scale-[0.99] border-[#040A38]/30 bg-[#F4F6FA] opacity-55 shadow-inner'
                    : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1] hover:bg-[#F8FAFC]/80',
                )}
              >
                {/* Signal Green Insertion Indicator */}
                {showDropAbove ? (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-[5px] left-3 right-3 z-10 flex items-center"
                  >
                    <span className="h-2 w-2 rounded-full bg-[#2ED45A]" />
                    <span className="h-[2px] flex-1 rounded-full bg-[#2ED45A]" />
                  </div>
                ) : null}

                {showDropBelow ? (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-[5px] left-3 right-3 z-10 flex items-center"
                  >
                    <span className="h-2 w-2 rounded-full bg-[#2ED45A]" />
                    <span className="h-[2px] flex-1 rounded-full bg-[#2ED45A]" />
                  </div>
                ) : null}

                {/* Notion-style 6-dot drag handle */}
                <button
                  type="button"
                  draggable={!disabled}
                  onDragStart={(e) => handleHandleDragStart(e, item.id)}
                  onDragEnd={handleDragEnd}
                  aria-label={`Drag to reorder FAQ ${idx + 1}: ${item.question || 'Untitled question'}`}
                  title="Drag to reorder"
                  disabled={disabled}
                  className="inline-flex h-8 w-6 shrink-0 cursor-grab items-center justify-center rounded-md text-[#94A3B8] transition-colors hover:bg-[#F1F5F9] hover:text-[#040A38] active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <GripVertical className="h-4 w-4" />
                </button>

                {/* Order Badge */}
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#F4F6FA] font-mono text-[11px] font-bold text-[#040A38]">
                  {String(idx + 1).padStart(2, '0')}
                </span>

                {/* Compact Content Summary */}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex max-w-[200px] shrink-0 items-center truncate rounded-full border border-[#E2E8F0] bg-[#F4F6FA] px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.06em] text-[#4B5563]">
                      {item.category || 'UNCATEGORIZED'}
                    </span>
                    <span className="truncate text-sm font-semibold text-[#040A38]">
                      {item.question || 'Untitled question'}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-[#64748B]">
                    {item.answer || 'No answer written yet.'}
                  </p>
                </div>

                {/* Row Actions */}
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openDetailsModal(item)}
                    disabled={disabled}
                    className="inline-flex h-8 items-center rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#040A38] transition-colors hover:border-[#040A38] hover:bg-[#040A38] hover:text-white disabled:opacity-50"
                  >
                    Details
                  </button>

                  <button
                    type="button"
                    onClick={() => openAddModal(idx)}
                    disabled={disabled || items.length >= 24}
                    aria-label={`Add question below FAQ ${idx + 1}`}
                    title="Add question below"
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-semibold text-[#4B5563] transition-colors hover:border-[#040A38] hover:bg-[#F4F6FA] hover:text-[#040A38] disabled:opacity-40"
                  >
                    <CornerDownRight className="h-3.5 w-3.5" />
                    <span className="hidden md:inline">Add below</span>
                  </button>

                  <button
                    type="button"
                    aria-label={`Delete FAQ ${idx + 1}`}
                    title="Delete question"
                    onClick={() => handleDelete(item.id)}
                    disabled={disabled}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#64748B] transition-colors hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#991B1B] disabled:opacity-40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit FAQ Question Modal */}
      <CmsModal
        open={modalState !== null}
        onClose={closeModal}
        title={modalState?.mode === 'edit' ? 'FAQ Question Details' : 'Add FAQ Question'}
        subtitle={
          modalState?.mode === 'edit'
            ? `Viewing & editing Question #${editingIndex + 1}. Click Save & Publish Live afterward to publish.`
            : modalState?.insertAfterIndex !== null && modalState?.insertAfterIndex !== undefined
              ? `Will be inserted directly below Question #${modalState.insertAfterIndex + 1}.`
              : 'Will be added to the end of your FAQ list.'
        }
        ariaLabel={modalState?.mode === 'edit' ? 'FAQ Question Details' : 'Add FAQ Question'}
        size="md"
        badge={
          modalState?.mode === 'edit' && editingIndex >= 0 ? (
            <Badge
              variant="secondary"
              className="font-mono text-[10px] uppercase tracking-[0.06em]"
            >
              #{String(editingIndex + 1).padStart(2, '0')}
            </Badge>
          ) : undefined
        }
        footer={
          <>
            {modalState?.mode === 'edit' ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleDelete(modalState.itemId)}
                className="h-9 rounded-lg border-[#FECACA] bg-white px-3 text-xs font-semibold text-[#991B1B] hover:bg-[#FEF2F2]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </Button>
            ) : (
              <span className="font-mono text-[10px] text-[#64748B]">
                Staged locally until Save &amp; Publish Live
              </span>
            )}

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={closeModal}
                className="h-9 rounded-full border-[#CBD5E1] bg-white px-4 text-xs font-semibold text-[#040A38] hover:border-[#040A38]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                form="faq-question-modal-form"
                size="sm"
                className="h-9 rounded-full bg-[#2ED45A] px-5 text-xs font-bold text-[#040A38] hover:bg-[#25BA4D]"
              >
                {modalState?.mode === 'edit' ? 'Apply Changes' : 'Add Question'}
              </Button>
            </div>
          </>
        }
      >
        <form id="faq-question-modal-form" onSubmit={handleModalSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="faq-modal-category" className="text-xs font-semibold text-[#040A38]">
              Category Group
            </Label>
            <Input
              id="faq-modal-category"
              list="faq-modal-category-suggestions"
              value={draft.category}
              onChange={(e) => {
                setModalError(null);
                setDraft((prev) => ({ ...prev, category: e.target.value }));
              }}
              placeholder="ADMISSIONS & COHORTS"
              className="rounded-xl border-[#CBD5E1] text-xs font-semibold uppercase tracking-wide text-[#040A38]"
            />
            <datalist id="faq-modal-category-suggestions">
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat} />
              ))}
            </datalist>
            <div className="flex flex-wrap gap-1.5">
              {categoryOptions.map((cat) => {
                const isSelected = draft.category.trim().toUpperCase() === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setModalError(null);
                      setDraft((prev) => ({ ...prev, category: cat }));
                    }}
                    className={cn(
                      'rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.04em] transition-colors',
                      isSelected
                        ? 'bg-[#040A38] text-white'
                        : 'border border-[#E2E8F0] bg-[#F4F6FA] text-[#4B5563] hover:border-[#040A38] hover:text-[#040A38]',
                    )}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="faq-modal-question" className="text-xs font-semibold text-[#040A38]">
              Question
            </Label>
            <Input
              id="faq-modal-question"
              value={draft.question}
              onChange={(e) => {
                setModalError(null);
                setDraft((prev) => ({ ...prev, question: e.target.value }));
              }}
              placeholder="Does my child need prior coding experience?"
              className="rounded-xl border-[#CBD5E1] text-sm font-medium text-[#040A38]"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="faq-modal-answer" className="text-xs font-semibold text-[#040A38]">
              Answer
            </Label>
            <Textarea
              id="faq-modal-answer"
              rows={5}
              value={draft.answer}
              onChange={(e) => {
                setModalError(null);
                setDraft((prev) => ({ ...prev, answer: e.target.value }));
              }}
              placeholder="Write a clear, helpful response for families..."
              className="rounded-xl border-[#CBD5E1] text-sm leading-relaxed text-[#040A38]"
            />
          </div>

          {modalError ? (
            <p
              role="alert"
              className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-xs font-medium text-[#991B1B]"
            >
              {modalError}
            </p>
          ) : null}
        </form>
      </CmsModal>
    </div>
  );
}
