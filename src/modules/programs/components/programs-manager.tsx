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
  Trash2,
  X,
} from 'lucide-react';
import { FormErrorSummary } from '@/components/shared/form-error-summary';
import { MarkdownEditor } from '@/components/shared/markdown-editor';
import { ResponsivePreviewModal } from '@/components/shared/responsive-preview-modal';
import { SafeImage } from '@/components/shared/safe-image';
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

  return (
    <div className="flex flex-col gap-5">
      {/* Top Feedback Banner */}
      {feedback ? (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className="flex items-center gap-2.5 rounded-lg border border-zinc-400 bg-zinc-50 px-4 py-3 text-sm text-zinc-900"
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      ) : null}

      {/* Main Split Grid */}
      <div className={cn('grid items-start gap-5', drawerOpen ? 'xl:grid-cols-[1fr_460px]' : '')}>
        {/* Left: Filters + Table */}
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
              <Input
                aria-label="Search programs"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title or slug..."
                className="pl-9"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { key: 'ALL', label: `All (${programs.length})` },
                  { key: 'PUBLISHED', label: `Published (${publishedCount})` },
                  { key: 'DRAFT', label: `Draft (${draftCount})` },
                ] as const
              ).map((pill) => (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => setStatusFilter(pill.key)}
                  className={cn(
                    'rounded-full px-3 py-1.5 text-xs font-semibold transition-colors',
                    statusFilter === pill.key
                      ? 'bg-zinc-900 text-white'
                      : 'border border-zinc-300 bg-zinc-100 text-zinc-900 hover:bg-zinc-200',
                  )}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter by age group"
              value={ageFilter}
              onChange={(e) => setAgeFilter(e.target.value)}
              className="h-10 rounded-md border border-zinc-300 bg-white px-3 text-xs font-medium text-zinc-900"
            >
              <option value="ALL">All Age Groups</option>
              {AGE_GROUPS.map((age) => (
                <option key={age} value={age}>
                  {age}
                </option>
              ))}
            </select>

            <Button type="button" onClick={openNewDrawer}>
              <Plus className="h-4 w-4" />
              New Program
            </Button>
          </div>

          <div className="overflow-hidden rounded-xl border border-zinc-300 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-zinc-300 bg-zinc-100 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    <th className="px-4 py-2.5">Program &amp; Slug</th>
                    <th className="w-28 px-3 py-2.5">Age Group</th>
                    <th className="w-28 px-3 py-2.5">Status</th>
                    <th className="w-32 px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 text-sm">
                  {filteredPrograms.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-10 text-center text-sm text-zinc-500">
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
                            isSelected ? 'bg-zinc-100' : 'hover:bg-zinc-50',
                          )}
                        >
                          <td className="px-4 py-3">
                            <div className="flex flex-col">
                              <span className="font-semibold text-zinc-900">{program.title}</span>
                              <span className="text-[11px] text-zinc-500">/{program.slug}</span>
                            </div>
                          </td>
                          <td className="px-3 py-3 text-xs font-medium text-zinc-600">
                            {program.ageGroup}
                          </td>
                          <td className="px-3 py-3">
                            <Badge
                              variant={program.status === 'PUBLISHED' ? 'secondary' : 'outline'}
                              className={
                                program.status === 'DRAFT' ? 'border-zinc-500 text-zinc-600' : ''
                              }
                            >
                              {program.status}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {program.status === 'PUBLISHED' ? (
                                <Link
                                  href={`/programs/${program.slug}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={`View ${program.title} live`}
                                  className="inline-flex h-7 w-7 items-center justify-center rounded border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100"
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
                                className="inline-flex items-center gap-1 rounded border border-zinc-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-900 hover:bg-zinc-100"
                              >
                                <Eye className="h-3 w-3" />
                                Preview
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditDrawer(program)}
                                className="rounded border border-zinc-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-900 hover:bg-zinc-100"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(program)}
                                className="rounded border border-zinc-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-900 hover:bg-zinc-100"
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

            <div className="flex items-center justify-between border-t border-zinc-200 bg-zinc-100 px-4 py-2.5 text-[11px] text-zinc-500">
              <span>
                Showing {filteredPrograms.length} of {programs.length} • DRAFT items are excluded
                from the public site
              </span>
            </div>
          </div>
        </div>

        {/* Right Slide-Over Editor Drawer */}
        {drawerOpen ? (
          <aside
            aria-label="Program Editor"
            className="flex flex-col gap-4 rounded-xl border border-zinc-500 bg-white p-5"
          >
            <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-zinc-900">
                  {form.id ? 'Edit Program' : 'New Program'}
                </h2>
                <Badge variant={form.status === 'PUBLISHED' ? 'secondary' : 'outline'}>
                  {form.status}
                </Badge>
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 px-2.5 text-[11px]"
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
                <button
                  type="button"
                  aria-label="Close editor"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded border border-zinc-300 bg-white p-1 text-zinc-700 hover:bg-zinc-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="space-y-3.5">
              <div className="space-y-1">
                <Label htmlFor="prog-title" className="text-xs font-semibold">
                  Title
                </Label>
                <Input
                  id="prog-title"
                  value={form.title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="Robotics & Real-World Engineering"
                  aria-invalid={Boolean(fieldErrors.title)}
                  className={fieldErrors.title ? 'border-red-500' : undefined}
                  disabled={isSubmitting}
                />
                {fieldErrors.title ? (
                  <p className="text-xs font-medium text-red-700">{fieldErrors.title}</p>
                ) : null}
              </div>

              <div className="space-y-1">
                <Label htmlFor="prog-slug" className="text-xs font-semibold">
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
                  className={fieldErrors.slug ? 'border-red-500' : undefined}
                  disabled={isSubmitting}
                />
                {fieldErrors.slug ? (
                  <p className="text-xs font-medium text-red-700">{fieldErrors.slug}</p>
                ) : null}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="prog-age" className="text-xs font-semibold">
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
                    className="flex h-10 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-900"
                  >
                    {AGE_GROUPS.map((age) => (
                      <option key={age} value={age}>
                        {age}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.ageGroup ? (
                    <p className="text-xs font-medium text-red-700">{fieldErrors.ageGroup}</p>
                  ) : null}
                </div>

                <div className="space-y-1">
                  <Label htmlFor="prog-duration" className="text-xs font-semibold">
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
                    className={fieldErrors.duration ? 'border-red-500' : undefined}
                    disabled={isSubmitting}
                  />
                  {fieldErrors.duration ? (
                    <p className="text-xs font-medium text-red-700">{fieldErrors.duration}</p>
                  ) : null}
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="prog-format" className="text-xs font-semibold">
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
                  className={fieldErrors.format ? 'border-red-500' : undefined}
                  disabled={isSubmitting}
                />
                {fieldErrors.format ? (
                  <p className="text-xs font-medium text-red-700">{fieldErrors.format}</p>
                ) : null}
              </div>

              <div className="space-y-1">
                <Label htmlFor="prog-summary" className="text-xs font-semibold">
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
                  className={fieldErrors.summary ? 'border-red-500' : undefined}
                  disabled={isSubmitting}
                />
                {fieldErrors.summary ? (
                  <p className="text-xs font-medium text-red-700">{fieldErrors.summary}</p>
                ) : null}
              </div>

              {/* Cover Image */}
              <div className="flex flex-col gap-2.5 rounded-lg border border-zinc-300 bg-zinc-100 p-3">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="prog-image" className="text-xs font-semibold">
                    Cover Image (Optional)
                  </Label>
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7 bg-white px-2.5 text-[11px]"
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
                        className="h-7 px-2 text-[11px]"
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
                <div className="flex items-center gap-3">
                  <SafeImage
                    src={form.imageUrl || null}
                    alt={form.imageAlt || form.title || 'Program Cover'}
                    placeholderLabel="Cover"
                    className="h-14 w-20 shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <Input
                      id="prog-image"
                      value={form.imageUrl}
                      onChange={(e) => {
                        clearFieldError('imageUrl');
                        setForm((prev) => ({ ...prev, imageUrl: e.target.value }));
                      }}
                      placeholder="https://... or /api/v1/media/..."
                      className={cn('h-8 bg-white text-xs', fieldErrors.imageUrl && 'border-red-500')}
                      disabled={isSubmitting}
                    />
                  </div>
                </div>
                <Input
                  aria-label="Cover Image Alt Text"
                  value={form.imageAlt}
                  onChange={(e) => {
                    clearFieldError('imageAlt');
                    setForm((prev) => ({ ...prev, imageAlt: e.target.value }));
                  }}
                  placeholder="Image alt text for accessibility"
                  className={cn('h-8 bg-white text-xs', fieldErrors.imageAlt && 'border-red-500')}
                  disabled={isSubmitting}
                />
                {fieldErrors.imageUrl ? (
                  <p className="text-xs font-medium text-red-700">{fieldErrors.imageUrl}</p>
                ) : null}
                {fieldErrors.imageAlt ? (
                  <p className="text-xs font-medium text-red-700">{fieldErrors.imageAlt}</p>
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
              <div className="flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-[#F4F6FA] p-3.5">
                <div>
                  <span className="text-xs font-bold text-[#040A38]">
                    Cohort Signals &amp; Outcomes
                  </span>
                  <p className="text-[11px] text-[#4B5563]">
                    Displayed on the landing card and inside the Program Detail cohort panel.
                  </p>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="prog-enrollment" className="text-[11px] font-semibold">
                      Enrollment Badge
                    </Label>
                    <Input
                      id="prog-enrollment"
                      value={form.enrollmentText}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, enrollmentText: e.target.value }))
                      }
                      placeholder="48 Enrolled • 4 Spots Left"
                      className="h-8 bg-white text-xs"
                      disabled={isSubmitting}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="prog-cohort-title" className="text-[11px] font-semibold">
                      Cohort Panel Heading
                    </Label>
                    <Input
                      id="prog-cohort-title"
                      value={form.cohortTitle}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, cohortTitle: e.target.value }))
                      }
                      placeholder="Spring 2026 Studio Cohort"
                      className="h-8 bg-white text-xs"
                      disabled={isSubmitting}
                    />
                  </div>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="prog-rating" className="text-[11px] font-semibold">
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
                      className="h-8 bg-white text-xs"
                      disabled={isSubmitting}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="prog-review-count" className="text-[11px] font-semibold">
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
                      className="h-8 bg-white text-xs"
                      disabled={isSubmitting}
                    />
                  </div>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="prog-ratio" className="text-[11px] font-semibold">
                      Mentor Ratio
                    </Label>
                    <Input
                      id="prog-ratio"
                      value={form.mentorRatio}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, mentorRatio: e.target.value }))
                      }
                      placeholder="12:1 Mentor Ratio"
                      className="h-8 bg-white text-xs"
                      disabled={isSubmitting}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="prog-kit" className="text-[11px] font-semibold">
                      Hardware / Kit Note
                    </Label>
                    <Input
                      id="prog-kit"
                      value={form.kitNote}
                      onChange={(e) => setForm((prev) => ({ ...prev, kitNote: e.target.value }))}
                      placeholder="Starter Kit Included"
                      className="h-8 bg-white text-xs"
                      disabled={isSubmitting}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="prog-outcomes" className="text-[11px] font-semibold">
                    What Kids Build Chips (comma-separated, up to 6)
                  </Label>
                  <Input
                    id="prog-outcomes"
                    value={form.outcomesText}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, outcomesText: e.target.value }))
                    }
                    placeholder="Tactile Circuits, Visual Logic, Family Demo Day"
                    className="h-8 bg-white text-xs"
                    disabled={isSubmitting}
                  />
                </div>

                {/* Family Voices (shown inside Program Detail page only) */}
                <div className="space-y-2 border-t border-[#E2E8F0] pt-2.5">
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
                      className="h-7 bg-white px-2 text-[11px]"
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
                      className="flex flex-col gap-2 rounded-lg border border-[#E2E8F0] bg-white p-2.5"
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
                        className="min-h-[56px] text-xs"
                        disabled={isSubmitting}
                      />
                      <div className="grid grid-cols-[1fr_76px] gap-2">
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
                          className="h-8 text-xs"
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
                          className="h-8 text-xs"
                          disabled={isSubmitting}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label className="flex items-center gap-2 text-xs font-medium text-[#040A38]">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) => setForm((prev) => ({ ...prev, isFeatured: e.target.checked }))}
                    disabled={isSubmitting}
                    className="h-4 w-4 rounded border-[#CBD5E1] accent-[#040A38]"
                  />
                  Featured track on landing page
                </label>

                <label className="flex items-center gap-2 text-xs font-medium text-[#040A38]">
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

            {/* Explicit Save Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 pt-3">
              {form.id ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isSubmitting}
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
                >
                  Save Draft
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={isSubmitting}
                  onClick={() => handleSave('PUBLISHED')}
                >
                  {isSubmitting ? 'Saving...' : 'Publish'}
                </Button>
              </div>
            </div>
          </aside>
        ) : null}
      </div>

      {/* Delete Confirmation Dialog */}
      {deleteTarget ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm delete program"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-zinc-400 bg-white p-6">
            <h3 className="text-base font-bold text-zinc-900">Delete Program?</h3>
            <p className="mt-2 text-sm text-zinc-600">
              Permanently delete <strong>{deleteTarget.title}</strong> (<code>/{deleteTarget.slug}</code>)?
              This action is logged to the Audit Log and cannot be undone.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </Button>
              <Button type="button" disabled={isSubmitting} onClick={confirmDelete}>
                {isSubmitting ? 'Deleting...' : 'Confirm Delete'}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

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
