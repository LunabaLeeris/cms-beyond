'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Eye,
  Image as ImageIcon,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { FormErrorSummary } from '@/components/shared/form-error-summary';
import { MarkdownEditor } from '@/components/shared/markdown-editor';
import { ResponsivePreviewModal } from '@/components/shared/responsive-preview-modal';
import { SafeImage } from '@/components/shared/safe-image';
import { CmsModal } from '@/modules/admin/components/cms-modal';
import { CmsSegmentedControl } from '@/modules/admin/components/cms-primitives';
import {
  ProgramPreviewCanvas,
  type ProgramPreviewData,
} from '@/modules/admin/components/cms-preview-renderers';
import { MediaPickerModal } from '@/modules/media/components/media-picker-modal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { slugify } from '@/lib/validation/url';
import type { AdminProgramDTO } from '@/modules/programs/dal';
import {
  parseProgramMetadata,
  type ProgramMetadata,
  type ProgramTestimonial,
} from '@/modules/programs/metadata';
import { AGE_GROUPS, type AgeGroupValue } from '@/modules/programs/schema';

export interface ProgramsManagerProps {
  initialPrograms: AdminProgramDTO[];
}

interface ProgramFormState {
  id: string | null;
  title: string;
  slug: string;
  slugTouched: boolean;
  ageGroup: AgeGroupValue;
  duration: string;
  format: string;
  summary: string;
  bodyMarkdown: string;
  imageUrl: string;
  imageAlt: string;
  enrollmentText: string;
  rating: string;
  reviewCount: string;
  mentorRatio: string;
  kitNote: string;
  cohortTitle: string;
  outcomesText: string;
  testimonials: ProgramTestimonial[];
  useDarkCard: boolean;
  isFeatured: boolean;
  status: 'DRAFT' | 'PUBLISHED';
}

function emptyProgramForm(): ProgramFormState {
  return {
    id: null,
    title: '',
    slug: '',
    slugTouched: false,
    ageGroup: 'Ages 11-14',
    duration: '',
    format: '',
    summary: '',
    bodyMarkdown: '',
    imageUrl: '',
    imageAlt: '',
    enrollmentText: '',
    rating: '',
    reviewCount: '',
    mentorRatio: '',
    kitNote: '',
    cohortTitle: '',
    outcomesText: '',
    testimonials: [],
    useDarkCard: false,
    isFeatured: false,
    status: 'DRAFT',
  };
}

function programToForm(p: AdminProgramDTO): ProgramFormState {
  const validAge = AGE_GROUPS.includes(p.ageGroup as AgeGroupValue)
    ? (p.ageGroup as AgeGroupValue)
    : 'Ages 11-14';
  const meta = parseProgramMetadata(p.metadata);
  return {
    id: p.id,
    title: p.title,
    slug: p.slug,
    slugTouched: true,
    ageGroup: validAge,
    duration: p.duration ?? '',
    format: p.format ?? '',
    summary: p.summary,
    bodyMarkdown: p.bodyMarkdown,
    imageUrl: p.imageUrl ?? '',
    imageAlt: p.imageAlt ?? '',
    enrollmentText: meta.enrollmentText ?? '',
    rating: typeof meta.rating === 'number' ? String(meta.rating) : '',
    reviewCount: typeof meta.reviewCount === 'number' ? String(meta.reviewCount) : '',
    mentorRatio: meta.mentorRatio ?? '',
    kitNote: meta.kitNote ?? '',
    cohortTitle: meta.cohortTitle ?? '',
    outcomesText: meta.outcomes.join(', '),
    testimonials: meta.testimonials.map((t) => ({ ...t })),
    useDarkCard: meta.useDarkCard,
    isFeatured: p.isFeatured,
    status: p.status,
  };
}

function formToProgramMetadata(form: ProgramFormState): ProgramMetadata {
  const parsedRating = form.rating.trim() ? Number(form.rating) : null;
  const parsedReviews = form.reviewCount.trim() ? Number.parseInt(form.reviewCount, 10) : null;
  const outcomes = form.outcomesText
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 6);
  const testimonials = form.testimonials
    .map((t) => ({
      quote: t.quote.trim(),
      author: t.author.trim(),
      rating: Number.isFinite(t.rating) ? Math.min(5, Math.max(1, t.rating)) : 5,
    }))
    .filter((t) => t.quote.length > 0 || t.author.length > 0);

  return {
    enrollmentText: form.enrollmentText.trim() || null,
    rating: parsedRating !== null && Number.isFinite(parsedRating) ? parsedRating : null,
    reviewCount: parsedReviews !== null && Number.isFinite(parsedReviews) ? parsedReviews : null,
    mentorRatio: form.mentorRatio.trim() || null,
    kitNote: form.kitNote.trim() || null,
    cohortTitle: form.cohortTitle.trim() || null,
    outcomes,
    testimonials,
    useDarkCard: form.useDarkCard,
  };
}

export function ProgramsManager({ initialPrograms }: ProgramsManagerProps) {
  const router = useRouter();
  const [programs, setPrograms] = React.useState<AdminProgramDTO[]>(initialPrograms);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<'ALL' | 'PUBLISHED' | 'DRAFT'>('ALL');
  const [ageFilter, setAgeFilter] = React.useState<string>('ALL');

  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [form, setForm] = React.useState<ProgramFormState>(emptyProgramForm);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [drawerErrorMessage, setDrawerErrorMessage] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [mediaPickerOpen, setMediaPickerOpen] = React.useState(false);
  const [previewTarget, setPreviewTarget] = React.useState<ProgramPreviewData | null>(null);
  const [previewMode, setPreviewMode] = React.useState<'card' | 'detail'>('card');
  const [deleteTarget, setDeleteTarget] = React.useState<AdminProgramDTO | null>(null);
  const [feedback, setFeedback] = React.useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const publishedCount = programs.filter((p) => p.status === 'PUBLISHED').length;
  const draftCount = programs.filter((p) => p.status === 'DRAFT').length;

  const filteredPrograms = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return programs.filter((p) => {
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (ageFilter !== 'ALL' && p.ageGroup !== ageFilter) return false;
      if (q && !`${p.title} ${p.slug} ${p.ageGroup}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [programs, searchQuery, statusFilter, ageFilter]);

  function clearFieldError(field: string) {
    setFieldErrors((prev) => {
      if (!(field in prev)) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function openNewDrawer() {
    setForm(emptyProgramForm());
    setFieldErrors({});
    setDrawerErrorMessage(null);
    setFeedback(null);
    setDrawerOpen(true);
  }

  function openEditDrawer(program: AdminProgramDTO) {
    setForm(programToForm(program));
    setFieldErrors({});
    setDrawerErrorMessage(null);
    setFeedback(null);
    setDrawerOpen(true);
  }

  function handleTitleChange(nextTitle: string) {
    clearFieldError('title');
    clearFieldError('slug');
    setForm((prev) => ({
      ...prev,
      title: nextTitle,
      slug: prev.slugTouched ? prev.slug : slugify(nextTitle),
    }));
  }

  async function handleSave(targetStatus: 'DRAFT' | 'PUBLISHED') {
    setIsSubmitting(true);
    setFieldErrors({});
    setDrawerErrorMessage(null);
    setFeedback(null);

    const payload = {
      title: form.title,
      slug: form.slug.trim() || undefined,
      ageGroup: form.ageGroup,
      duration: form.duration.trim() || null,
      format: form.format.trim() || null,
      summary: form.summary,
      bodyMarkdown: form.bodyMarkdown,
      imageUrl: form.imageUrl.trim(),
      imageAlt: form.imageAlt.trim() || null,
      metadata: formToProgramMetadata(form),
      isFeatured: form.isFeatured,
      status: targetStatus,
    };

    try {
      const isEdit = Boolean(form.id);
      const url = isEdit ? `/api/v1/admin/programs/${form.id}` : '/api/v1/admin/programs';
      const method = isEdit ? 'PATCH' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await response.json().catch(() => null)) as {
        program?: AdminProgramDTO;
        error?: { code?: string; message?: string; details?: Array<{ field: string; message: string }> };
      } | null;

      if (!response.ok || !data?.program) {
        const nextErrors: Record<string, string> = {};
        for (const d of data?.error?.details ?? []) {
          nextErrors[d.field] = d.message;
        }
        if (response.status === 409) {
          nextErrors.slug = data?.error?.message ?? 'Slug already exists';
        }
        const errMsg = data?.error?.message ?? 'Unable to save program.';
        setFieldErrors(nextErrors);
        setDrawerErrorMessage(errMsg);
        setFeedback({
          type: 'error',
          text: errMsg,
        });
        return;
      }

      const saved = data.program;
      setPrograms((prev) =>
        isEdit ? prev.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...prev],
      );
      setForm(programToForm(saved));
      setFieldErrors({});
      setDrawerErrorMessage(null);
      setFeedback({
        type: 'success',
        text:
          targetStatus === 'PUBLISHED'
            ? `Published "${saved.title}" live to /.`
            : `Saved "${saved.title}" as Draft.`,
      });
      router.refresh();
    } catch {
      setDrawerErrorMessage('Unable to reach the server. Please try again.');
      setFeedback({ type: 'error', text: 'Unable to reach the server. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setIsSubmitting(true);
    setFeedback(null);

    try {
      const response = await fetch(`/api/v1/admin/programs/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        setFeedback({ type: 'error', text: data?.error?.message ?? 'Failed to delete program.' });
        return;
      }

      setPrograms((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      if (form.id === deleteTarget.id) {
        setDrawerOpen(false);
        setForm(emptyProgramForm());
      }
      setFeedback({ type: 'success', text: `Deleted program "${deleteTarget.title}".` });
      setDeleteTarget(null);
      router.refresh();
    } catch {
      setDrawerErrorMessage('Unable to reach the server. Please try again.');
      setFeedback({ type: 'error', text: 'Unable to reach the server. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  }

  const isEditorOccluded = Boolean(mediaPickerOpen || previewTarget || deleteTarget);

  return (
    <div className="flex flex-col gap-5">
      {/* Top Feedback Banner */}
      {feedback ? (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={cn(
            'flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium',
            feedback.type === 'success'
              ? 'border-[#BBF7D0] bg-[#ECFDF5] text-[#14532D]'
              : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]',
          )}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2ED45A]" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-[#DC2626]" />
          )}
          <span>{feedback.text}</span>
        </div>
      ) : null}

      {/* Full-Width Programs Workspace */}
      <div className="flex min-w-0 flex-col gap-4">
        {/* Filter & Action Toolbar */}
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-3.5 shadow-xs">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#64748B]" />
            <Input
              aria-label="Search programs"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title or slug..."
              className="h-9 rounded-xl border-[#CBD5E1] bg-[#F8FAFC] pl-9 text-sm text-[#040A38] placeholder:text-[#64748B] focus-visible:bg-white focus-visible:ring-[#040A38]/20"
            />
          </div>

          <CmsSegmentedControl
            ariaLabel="Filter programs by status"
            size="sm"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { id: 'ALL', label: `All (${programs.length})` },
              { id: 'PUBLISHED', label: `Published (${publishedCount})` },
              { id: 'DRAFT', label: `Draft (${draftCount})` },
            ]}
          />

          <select
            aria-label="Filter by age group"
            value={ageFilter}
            onChange={(e) => setAgeFilter(e.target.value)}
            className="h-9 rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#040A38] transition-colors focus:border-[#040A38] focus:outline-none focus:ring-2 focus:ring-[#040A38]/15"
          >
            <option value="ALL">All Age Groups</option>
            {AGE_GROUPS.map((age) => (
              <option key={age} value={age}>
                {age}
              </option>
            ))}
          </select>

          <Button
            type="button"
            onClick={openNewDrawer}
            className="h-9 rounded-full bg-[#040A38] px-4 text-xs font-semibold text-white hover:bg-[#0B1554]"
          >
            <Plus className="h-4 w-4" />
            New Program
          </Button>
        </div>

        {/* Programs Table */}
        <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#4B5563]">
                  <th className="px-5 py-3">Program &amp; Slug</th>
                  <th className="w-40 px-3 py-3">Age Group</th>
                  <th className="w-32 px-3 py-3">Status</th>
                  <th className="w-56 px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-sm">
                {filteredPrograms.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-12 text-center text-sm text-[#4B5563]">
                      No programs match your current filters.
                    </td>
                  </tr>
                ) : (
                  filteredPrograms.map((program) => {
                    const isSelected = drawerOpen && form.id === program.id;
                    return (
                      <tr
                        key={program.id}
                        className={cn(
                          'transition-colors',
                          isSelected ? 'bg-[#ECFDF5]/50' : 'hover:bg-[#F8FAFC]',
                        )}
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3.5">
                            <SafeImage
                              src={program.imageUrl}
                              alt={program.imageAlt || program.title}
                              placeholderLabel="Track"
                              className="h-11 w-16 shrink-0 rounded-lg border border-[#E2E8F0] object-cover"
                            />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-[#040A38]">
                                  {program.title}
                                </span>
                                {program.isFeatured ? (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-[#DDF0FF] px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.06em] text-[#040A38]">
                                    <Sparkles className="h-2.5 w-2.5" />
                                    Featured
                                  </span>
                                ) : null}
                              </div>
                              <span className="block truncate font-mono text-[11px] text-[#64748B]">
                                /{program.slug}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3.5">
                          <div className="flex flex-col items-start gap-1">
                            <span className="inline-flex items-center rounded-full border border-[#E2E8F0] bg-[#F4F6FA] px-2.5 py-0.5 text-[11px] font-semibold text-[#040A38]">
                              {program.ageGroup}
                            </span>
                            {program.duration ? (
                              <span className="text-[11px] text-[#64748B]">
                                {program.duration}
                              </span>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-3 py-3.5">
                          <Badge
                            variant={program.status === 'PUBLISHED' ? 'success' : 'warning'}
                            className="font-mono text-[10px] uppercase tracking-[0.06em]"
                          >
                            {program.status}
                          </Badge>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {program.status === 'PUBLISHED' ? (
                              <Link
                                href={`/programs/${program.slug}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`View ${program.title} live`}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#4B5563] transition-colors hover:border-[#040A38] hover:bg-[#F4F6FA] hover:text-[#040A38]"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                              </Link>
                            ) : null}
                            <button
                              type="button"
                              onClick={() => {
                                setPreviewMode('card');
                                setPreviewTarget({
                                  title: program.title,
                                  slug: program.slug,
                                  ageGroup: program.ageGroup,
                                  duration: program.duration ?? '',
                                  format: program.format ?? '',
                                  summary: program.summary,
                                  bodyMarkdown: program.bodyMarkdown,
                                  imageUrl: program.imageUrl ?? '',
                                  imageAlt: program.imageAlt ?? '',
                                  status: program.status,
                                  metadata: program.metadata,
                                });
                              }}
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-semibold text-[#040A38] transition-colors hover:border-[#040A38] hover:bg-[#F4F6FA]"
                            >
                              <Eye className="h-3.5 w-3.5 text-[#4B5563]" />
                              Preview
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditDrawer(program)}
                              className="inline-flex h-8 items-center rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#040A38] transition-colors hover:border-[#040A38] hover:bg-[#040A38] hover:text-white"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(program)}
                              className="inline-flex h-8 items-center rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-semibold text-[#4B5563] transition-colors hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#991B1B]"
                            >
                              Del
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 py-2.5 text-[11px] font-medium text-[#4B5563]">
            <span>
              Showing {filteredPrograms.length} of {programs.length} &bull; DRAFT items are
              excluded from the public site
            </span>
          </div>
        </div>
      </div>

      {/* Centered Program Editor Modal */}
      <CmsModal
        open={drawerOpen}
        onClose={() => {
          if (!isSubmitting) setDrawerOpen(false);
        }}
        title={form.id ? 'Edit Program' : 'New Program'}
        subtitle="Configure track details, cover media, curriculum copy, and cohort highlights."
        ariaLabel="Program Editor"
        closeLabel="Close editor"
        size="xl"
        isOccluded={isEditorOccluded}
        badge={
          <Badge
            variant={form.status === 'PUBLISHED' ? 'success' : 'warning'}
            className="font-mono text-[10px] uppercase tracking-[0.06em]"
          >
            {form.status}
          </Badge>
        }
        headerActions={
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 rounded-lg border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#040A38] hover:border-[#040A38] hover:bg-[#F4F6FA]"
            onClick={() => {
              setPreviewMode('card');
              setPreviewTarget({
                title: form.title,
                slug: form.slug,
                ageGroup: form.ageGroup,
                duration: form.duration,
                format: form.format,
                summary: form.summary,
                bodyMarkdown: form.bodyMarkdown,
                imageUrl: form.imageUrl,
                imageAlt: form.imageAlt,
                status: form.status,
                metadata: formToProgramMetadata(form),
              });
            }}
          >
            <Eye className="h-3.5 w-3.5" />
            Preview Card
          </Button>
        }
        footer={
          <>
            {form.id ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSubmitting}
                className="h-9 rounded-lg border-[#FECACA] bg-white px-3 text-xs font-semibold text-[#991B1B] hover:bg-[#FEF2F2]"
                onClick={() => {
                  const current = programs.find((p) => p.id === form.id);
                  if (current) setDeleteTarget(current);
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </Button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSubmitting}
                onClick={() => handleSave('DRAFT')}
                className="h-9 rounded-full border-[#CBD5E1] bg-white px-4 text-xs font-semibold text-[#040A38] hover:border-[#040A38] hover:bg-[#F4F6FA]"
              >
                Save Draft
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={isSubmitting}
                onClick={() => handleSave('PUBLISHED')}
                className="h-9 rounded-full bg-[#2ED45A] px-5 text-xs font-bold text-[#040A38] hover:bg-[#25BA4D]"
              >
                {isSubmitting ? 'Saving...' : 'Publish'}
              </Button>
            </div>
          </>
        }
      >
        <div className="space-y-5">
          {/* Core Metadata */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="prog-title" className="text-xs font-semibold text-[#040A38]">
                Title
              </Label>
              <Input
                id="prog-title"
                value={form.title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="Robotics & Real-World Engineering"
                aria-invalid={Boolean(fieldErrors.title)}
                className={cn(
                  'rounded-xl border-[#CBD5E1] text-sm text-[#040A38]',
                  fieldErrors.title && 'border-[#EF4444]',
                )}
                disabled={isSubmitting}
              />
              {fieldErrors.title ? (
                <p className="text-xs font-medium text-[#991B1B]">{fieldErrors.title}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prog-slug" className="text-xs font-semibold text-[#040A38]">
                Slug (Auto-generated • Unique)
              </Label>
              <Input
                id="prog-slug"
                value={form.slug}
                onChange={(e) => {
                  clearFieldError('slug');
                  setForm((prev) => ({ ...prev, slug: e.target.value, slugTouched: true }));
                }}
                placeholder="robotics-real-world-engineering"
                aria-invalid={Boolean(fieldErrors.slug)}
                className={cn(
                  'rounded-xl border-[#CBD5E1] font-mono text-xs text-[#040A38]',
                  fieldErrors.slug && 'border-[#EF4444]',
                )}
                disabled={isSubmitting}
              />
              {fieldErrors.slug ? (
                <p className="text-xs font-medium text-[#991B1B]">{fieldErrors.slug}</p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="prog-age" className="text-xs font-semibold text-[#040A38]">
                Age Group
              </Label>
              <select
                id="prog-age"
                value={form.ageGroup}
                onChange={(e) => {
                  clearFieldError('ageGroup');
                  setForm((prev) => ({ ...prev, ageGroup: e.target.value as AgeGroupValue }));
                }}
                disabled={isSubmitting}
                className="flex h-10 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm text-[#040A38] focus:border-[#040A38] focus:outline-none focus:ring-2 focus:ring-[#040A38]/15"
              >
                {AGE_GROUPS.map((age) => (
                  <option key={age} value={age}>
                    {age}
                  </option>
                ))}
              </select>
              {fieldErrors.ageGroup ? (
                <p className="text-xs font-medium text-[#991B1B]">{fieldErrors.ageGroup}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prog-duration" className="text-xs font-semibold text-[#040A38]">
                Duration
              </Label>
              <Input
                id="prog-duration"
                value={form.duration}
                onChange={(e) => {
                  clearFieldError('duration');
                  setForm((prev) => ({ ...prev, duration: e.target.value }));
                }}
                placeholder="12 Weeks • Saturdays"
                className={cn(
                  'rounded-xl border-[#CBD5E1] text-sm text-[#040A38]',
                  fieldErrors.duration && 'border-[#EF4444]',
                )}
                disabled={isSubmitting}
              />
              {fieldErrors.duration ? (
                <p className="text-xs font-medium text-[#991B1B]">{fieldErrors.duration}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prog-format" className="text-xs font-semibold text-[#040A38]">
                Format (Optional)
              </Label>
              <Input
                id="prog-format"
                value={form.format}
                onChange={(e) => {
                  clearFieldError('format');
                  setForm((prev) => ({ ...prev, format: e.target.value }));
                }}
                placeholder="On-Campus Robotics Lab"
                className={cn(
                  'rounded-xl border-[#CBD5E1] text-sm text-[#040A38]',
                  fieldErrors.format && 'border-[#EF4444]',
                )}
                disabled={isSubmitting}
              />
              {fieldErrors.format ? (
                <p className="text-xs font-medium text-[#991B1B]">{fieldErrors.format}</p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prog-summary" className="text-xs font-semibold text-[#040A38]">
              Card Summary
            </Label>
            <Textarea
              id="prog-summary"
              rows={2}
              value={form.summary}
              onChange={(e) => {
                clearFieldError('summary');
                setForm((prev) => ({ ...prev, summary: e.target.value }));
              }}
              placeholder="Short summary shown on the landing page card..."
              aria-invalid={Boolean(fieldErrors.summary)}
              className={cn(
                'rounded-xl border-[#CBD5E1] text-sm text-[#040A38]',
                fieldErrors.summary && 'border-[#EF4444]',
              )}
              disabled={isSubmitting}
            />
            {fieldErrors.summary ? (
              <p className="text-xs font-medium text-[#991B1B]">{fieldErrors.summary}</p>
            ) : null}
          </div>

          {/* Cover Image */}
          <div className="flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-[#F4F6FA] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label htmlFor="prog-image" className="text-xs font-bold text-[#040A38]">
                Cover Image (Optional)
              </Label>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 rounded-lg border-[#CBD5E1] bg-white px-2.5 text-[11px] font-semibold text-[#040A38] hover:border-[#040A38]"
                  disabled={isSubmitting}
                  onClick={() => setMediaPickerOpen(true)}
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  Choose / Upload Image
                </Button>
                {form.imageUrl ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2 text-[11px] text-[#4B5563] hover:text-[#991B1B]"
                    disabled={isSubmitting}
                    onClick={() => {
                      clearFieldError('imageUrl');
                      clearFieldError('imageAlt');
                      setForm((prev) => ({ ...prev, imageUrl: '', imageAlt: '' }));
                    }}
                  >
                    Clear
                  </Button>
                ) : null}
              </div>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <SafeImage
                src={form.imageUrl || null}
                alt={form.imageAlt || form.title || 'Program Cover'}
                placeholderLabel="Cover"
                className="h-16 w-24 shrink-0 rounded-lg border border-[#E2E8F0] object-cover"
              />
              <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
                <Input
                  id="prog-image"
                  value={form.imageUrl}
                  onChange={(e) => {
                    clearFieldError('imageUrl');
                    setForm((prev) => ({ ...prev, imageUrl: e.target.value }));
                  }}
                  placeholder="https://... or /api/v1/media/..."
                  className={cn(
                    'h-9 rounded-lg border-[#CBD5E1] bg-white text-xs text-[#040A38]',
                    fieldErrors.imageUrl && 'border-[#EF4444]',
                  )}
                  disabled={isSubmitting}
                />
                <Input
                  aria-label="Cover Image Alt Text"
                  value={form.imageAlt}
                  onChange={(e) => {
                    clearFieldError('imageAlt');
                    setForm((prev) => ({ ...prev, imageAlt: e.target.value }));
                  }}
                  placeholder="Image alt text for accessibility"
                  className={cn(
                    'h-9 rounded-lg border-[#CBD5E1] bg-white text-xs text-[#040A38]',
                    fieldErrors.imageAlt && 'border-[#EF4444]',
                  )}
                  disabled={isSubmitting}
                />
              </div>
            </div>
            {fieldErrors.imageUrl ? (
              <p className="text-xs font-medium text-[#991B1B]">{fieldErrors.imageUrl}</p>
            ) : null}
            {fieldErrors.imageAlt ? (
              <p className="text-xs font-medium text-[#991B1B]">{fieldErrors.imageAlt}</p>
            ) : null}
          </div>

          <MarkdownEditor
            id="prog-body"
            value={form.bodyMarkdown}
            onChange={(val) => {
              clearFieldError('bodyMarkdown');
              setForm((prev) => ({ ...prev, bodyMarkdown: val }));
            }}
            disabled={isSubmitting}
            error={fieldErrors.bodyMarkdown}
          />

          {/* Cohort Details, Outcomes & Family Voices */}
          <div className="flex flex-col gap-3.5 rounded-xl border border-[#E2E8F0] bg-[#F4F6FA] p-4">
            <div>
              <span className="text-xs font-bold text-[#040A38]">
                Cohort Signals &amp; Outcomes
              </span>
              <p className="text-[11px] text-[#4B5563]">
                Displayed on the landing card and inside the Program Detail cohort panel.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="prog-enrollment" className="text-[11px] font-semibold text-[#040A38]">
                  Enrollment Badge
                </Label>
                <Input
                  id="prog-enrollment"
                  value={form.enrollmentText}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, enrollmentText: e.target.value }))
                  }
                  placeholder="48 Enrolled • 4 Spots Left"
                  className="h-9 rounded-lg border-[#CBD5E1] bg-white text-xs text-[#040A38]"
                  disabled={isSubmitting}
                />
              </div>
              <div className="space-y-1">
                <Label
                  htmlFor="prog-cohort-title"
                  className="text-[11px] font-semibold text-[#040A38]"
                >
                  Cohort Panel Heading
                </Label>
                <Input
                  id="prog-cohort-title"
                  value={form.cohortTitle}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, cohortTitle: e.target.value }))
                  }
                  placeholder="Spring 2026 Studio Cohort"
                  className="h-9 rounded-lg border-[#CBD5E1] bg-white text-xs text-[#040A38]"
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <div className="space-y-1">
                <Label htmlFor="prog-rating" className="text-[11px] font-semibold text-[#040A38]">
                  Parent Rating (1.0–5.0)
                </Label>
                <Input
                  id="prog-rating"
                  type="number"
                  step="0.1"
                  min="1"
                  max="5"
                  value={form.rating}
                  onChange={(e) => setForm((prev) => ({ ...prev, rating: e.target.value }))}
                  placeholder="4.9"
                  className="h-9 rounded-lg border-[#CBD5E1] bg-white text-xs text-[#040A38]"
                  disabled={isSubmitting}
                />
              </div>
              <div className="space-y-1">
                <Label
                  htmlFor="prog-review-count"
                  className="text-[11px] font-semibold text-[#040A38]"
                >
                  Review Count
                </Label>
                <Input
                  id="prog-review-count"
                  type="number"
                  min="0"
                  max="10000"
                  value={form.reviewCount}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, reviewCount: e.target.value }))
                  }
                  placeholder="44"
                  className="h-9 rounded-lg border-[#CBD5E1] bg-white text-xs text-[#040A38]"
                  disabled={isSubmitting}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="prog-ratio" className="text-[11px] font-semibold text-[#040A38]">
                  Mentor Ratio
                </Label>
                <Input
                  id="prog-ratio"
                  value={form.mentorRatio}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, mentorRatio: e.target.value }))
                  }
                  placeholder="12:1 Mentor Ratio"
                  className="h-9 rounded-lg border-[#CBD5E1] bg-white text-xs text-[#040A38]"
                  disabled={isSubmitting}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="prog-kit" className="text-[11px] font-semibold text-[#040A38]">
                  Hardware / Kit Note
                </Label>
                <Input
                  id="prog-kit"
                  value={form.kitNote}
                  onChange={(e) => setForm((prev) => ({ ...prev, kitNote: e.target.value }))}
                  placeholder="Starter Kit Included"
                  className="h-9 rounded-lg border-[#CBD5E1] bg-white text-xs text-[#040A38]"
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="prog-outcomes" className="text-[11px] font-semibold text-[#040A38]">
                What Kids Build Chips (comma-separated, up to 6)
              </Label>
              <Input
                id="prog-outcomes"
                value={form.outcomesText}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, outcomesText: e.target.value }))
                }
                placeholder="Tactile Circuits, Visual Logic, Family Demo Day"
                className="h-9 rounded-lg border-[#CBD5E1] bg-white text-xs text-[#040A38]"
                disabled={isSubmitting}
              />
            </div>

            {/* Family Voices (shown inside Program Detail page only) */}
            <div className="space-y-2.5 border-t border-[#E2E8F0] pt-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold text-[#040A38]">
                    Family Voices (Detail Page Only)
                  </span>
                  <p className="text-[10px] text-[#4B5563]">
                    Shown inside /programs/[slug] — kept off landing cards for clean scanning.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 rounded-lg border-[#CBD5E1] bg-white px-2.5 text-[11px] font-semibold text-[#040A38] hover:border-[#040A38]"
                  disabled={isSubmitting || form.testimonials.length >= 6}
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      testimonials: [
                        ...prev.testimonials,
                        { quote: '', author: '', rating: 5 },
                      ],
                    }))
                  }
                >
                  <Plus className="h-3 w-3" />
                  Add Review
                </Button>
              </div>

              {form.testimonials.map((t, idx) => (
                <div
                  key={idx}
                  className="flex flex-col gap-2 rounded-xl border border-[#E2E8F0] bg-white p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-semibold text-[#4B5563]">
                      Review #{idx + 1}
                    </span>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          testimonials: prev.testimonials.filter((_, i) => i !== idx),
                        }))
                      }
                      className="text-[11px] font-semibold text-[#991B1B] hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                  <Textarea
                    aria-label={`Review ${idx + 1} quote`}
                    rows={2}
                    value={t.quote}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        testimonials: prev.testimonials.map((item, i) =>
                          i === idx ? { ...item, quote: e.target.value } : item,
                        ),
                      }))
                    }
                    placeholder="Parent or student satisfaction quote..."
                    className="min-h-[56px] rounded-lg border-[#CBD5E1] text-xs text-[#040A38]"
                    disabled={isSubmitting}
                  />
                  <div className="grid grid-cols-[1fr_84px] gap-2">
                    <Input
                      aria-label={`Review ${idx + 1} author`}
                      value={t.author}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          testimonials: prev.testimonials.map((item, i) =>
                            i === idx ? { ...item, author: e.target.value } : item,
                          ),
                        }))
                      }
                      placeholder="David K. • Parent, Cohort 04"
                      className="h-8 rounded-lg border-[#CBD5E1] text-xs text-[#040A38]"
                      disabled={isSubmitting}
                    />
                    <Input
                      aria-label={`Review ${idx + 1} rating`}
                      type="number"
                      step="0.1"
                      min="1"
                      max="5"
                      value={t.rating}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          testimonials: prev.testimonials.map((item, i) =>
                            i === idx
                              ? { ...item, rating: Number(e.target.value) || 5 }
                              : item,
                          ),
                        }))
                      }
                      className="h-8 rounded-lg border-[#CBD5E1] text-xs text-[#040A38]"
                      disabled={isSubmitting}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Display Toggles */}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-xs font-semibold text-[#040A38] transition-colors hover:border-[#CBD5E1]">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(e) => setForm((prev) => ({ ...prev, isFeatured: e.target.checked }))}
                disabled={isSubmitting}
                className="h-4 w-4 rounded border-[#CBD5E1] accent-[#040A38]"
              />
              Featured track on landing page
            </label>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-xs font-semibold text-[#040A38] transition-colors hover:border-[#CBD5E1]">
              <input
                type="checkbox"
                checked={form.useDarkCard}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, useDarkCard: e.target.checked }))
                }
                disabled={isSubmitting}
                className="h-4 w-4 rounded border-[#CBD5E1] accent-[#040A38]"
              />
              Highlight with Space Navy dark card style
            </label>
          </div>

          <FormErrorSummary
            message={drawerErrorMessage}
            fieldErrors={fieldErrors}
            fieldLabels={{
              title: 'Title',
              slug: 'Slug',
              ageGroup: 'Age Group',
              summary: 'Card Summary',
              bodyMarkdown: 'Body (Safe Markdown)',
              imageUrl: 'Cover Image URL',
              imageAlt: 'Cover Image Alt Text',
            }}
          />
        </div>
      </CmsModal>

      {/* Delete Confirmation Modal */}
      <CmsModal
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!isSubmitting) setDeleteTarget(null);
        }}
        title="Delete Program?"
        ariaLabel="Confirm delete program"
        size="sm"
        zIndexClass="z-50"
        footer={
          <>
            <span />
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                onClick={() => setDeleteTarget(null)}
                className="rounded-full border-[#CBD5E1] text-xs font-semibold text-[#040A38]"
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={isSubmitting}
                onClick={confirmDelete}
                className="rounded-full bg-[#DC2626] px-4 text-xs font-semibold text-white hover:bg-[#B91C1C]"
              >
                {isSubmitting ? 'Deleting...' : 'Confirm Delete'}
              </Button>
            </div>
          </>
        }
      >
        {deleteTarget ? (
          <p className="text-sm leading-relaxed text-[#4B5563]">
            Permanently delete <strong className="text-[#040A38]">{deleteTarget.title}</strong> (
            <code className="rounded bg-[#F4F6FA] px-1.5 py-0.5 font-mono text-xs text-[#040A38]">
              /{deleteTarget.slug}
            </code>
            )? This action is logged to the Audit Log and cannot be undone.
          </p>
        ) : null}
      </CmsModal>

      <MediaPickerModal
        open={mediaPickerOpen}
        onClose={() => setMediaPickerOpen(false)}
        defaultFolderSlug="programs"
        title="Choose or Upload Program Cover Image"
        initialUrl={form.imageUrl}
        initialAltText={form.imageAlt}
        onSelect={({ url, altText }) => {
          clearFieldError('imageUrl');
          clearFieldError('imageAlt');
          setForm((prev) => ({ ...prev, imageUrl: url, imageAlt: altText }));
        }}
      />

      <ResponsivePreviewModal
        open={Boolean(previewTarget)}
        onClose={() => setPreviewTarget(null)}
        title={`Program Preview: ${previewTarget?.title.trim() || 'Untitled Program'}`}
        viewModes={[
          { id: 'card', label: 'Landing Card' },
          { id: 'detail', label: 'Detail Page' },
        ]}
        activeViewMode={previewMode}
        onViewModeChange={(mode) => setPreviewMode(mode as 'card' | 'detail')}
      >
        {(viewport) =>
          previewTarget ? (
            <ProgramPreviewCanvas
              program={previewTarget}
              viewport={viewport}
              mode={previewMode}
            />
          ) : null
        }
      </ResponsivePreviewModal>
    </div>
  );
}
