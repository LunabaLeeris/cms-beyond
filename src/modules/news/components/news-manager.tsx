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
  NewsPreviewCanvas,
  type NewsPreviewData,
} from '@/modules/admin/components/cms-preview-renderers';
import { MediaPickerModal } from '@/modules/media/components/media-picker-modal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { slugify } from '@/lib/validation/url';
import type { AdminNewsDTO } from '@/modules/news/dal';
import { NEWS_TYPES, type NewsTypeValue } from '@/modules/news/schema';

export interface NewsManagerProps {
  initialNews: AdminNewsDTO[];
}

interface NewsFormState {
  id: string | null;
  title: string;
  slug: string;
  slugTouched: boolean;
  type: NewsTypeValue;
  excerpt: string;
  bodyMarkdown: string;
  eventDate: string;
  eventLocation: string;
  imageUrl: string;
  imageAlt: string;
  isFeatured: boolean;
  status: 'DRAFT' | 'PUBLISHED';
}

function emptyNewsForm(): NewsFormState {
  return {
    id: null,
    title: '',
    slug: '',
    slugTouched: false,
    type: 'NEWS',
    excerpt: '',
    bodyMarkdown: '',
    eventDate: '',
    eventLocation: '',
    imageUrl: '',
    imageAlt: '',
    isFeatured: false,
    status: 'DRAFT',
  };
}

function toDateInputValue(iso: string | null): string {
  if (!iso) return '';
  return iso.slice(0, 10);
}

function newsToForm(n: AdminNewsDTO): NewsFormState {
  return {
    id: n.id,
    title: n.title,
    slug: n.slug,
    slugTouched: true,
    type: n.type,
    excerpt: n.excerpt,
    bodyMarkdown: n.bodyMarkdown,
    eventDate: toDateInputValue(n.eventDate),
    eventLocation: n.eventLocation ?? '',
    imageUrl: n.imageUrl ?? '',
    imageAlt: n.imageAlt ?? '',
    isFeatured: n.isFeatured,
    status: n.status,
  };
}

export function NewsManager({ initialNews }: NewsManagerProps) {
  const router = useRouter();
  const [items, setItems] = React.useState<AdminNewsDTO[]>(initialNews);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<'ALL' | 'PUBLISHED' | 'DRAFT'>('ALL');
  const [typeFilter, setTypeFilter] = React.useState<string>('ALL');

  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [form, setForm] = React.useState<NewsFormState>(emptyNewsForm);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [drawerErrorMessage, setDrawerErrorMessage] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [mediaPickerOpen, setMediaPickerOpen] = React.useState(false);
  const [previewTarget, setPreviewTarget] = React.useState<NewsPreviewData | null>(null);
  const [previewMode, setPreviewMode] = React.useState<'card' | 'detail'>('card');
  const [deleteTarget, setDeleteTarget] = React.useState<AdminNewsDTO | null>(null);
  const [feedback, setFeedback] = React.useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const publishedCount = items.filter((n) => n.status === 'PUBLISHED').length;
  const draftCount = items.filter((n) => n.status === 'DRAFT').length;

  const filteredItems = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((n) => {
      if (statusFilter !== 'ALL' && n.status !== statusFilter) return false;
      if (typeFilter !== 'ALL' && n.type !== typeFilter) return false;
      if (q && !`${n.title} ${n.slug} ${n.type}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, searchQuery, statusFilter, typeFilter]);

  function clearFieldError(field: string) {
    setFieldErrors((prev) => {
      if (!(field in prev)) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function openNewDrawer() {
    setForm(emptyNewsForm());
    setFieldErrors({});
    setDrawerErrorMessage(null);
    setFeedback(null);
    setDrawerOpen(true);
  }

  function openEditDrawer(item: AdminNewsDTO) {
    setForm(newsToForm(item));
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
      type: form.type,
      excerpt: form.excerpt,
      bodyMarkdown: form.bodyMarkdown,
      eventDate: form.eventDate.trim(),
      eventLocation: form.eventLocation.trim() || null,
      imageUrl: form.imageUrl.trim(),
      imageAlt: form.imageAlt.trim() || null,
      isFeatured: form.isFeatured,
      status: targetStatus,
    };

    try {
      const isEdit = Boolean(form.id);
      const url = isEdit ? `/api/v1/admin/news/${form.id}` : '/api/v1/admin/news';
      const method = isEdit ? 'PATCH' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await response.json().catch(() => null)) as {
        item?: AdminNewsDTO;
        error?: { message?: string; details?: Array<{ field: string; message: string }> };
      } | null;

      if (!response.ok || !data?.item) {
        const nextErrors: Record<string, string> = {};
        for (const d of data?.error?.details ?? []) {
          nextErrors[d.field] = d.message;
        }
        if (response.status === 409) {
          nextErrors.slug = data?.error?.message ?? 'Slug already exists';
        }
        const errMsg = data?.error?.message ?? 'Unable to save post.';
        setFieldErrors(nextErrors);
        setDrawerErrorMessage(errMsg);
        setFeedback({
          type: 'error',
          text: errMsg,
        });
        return;
      }

      const saved = data.item;
      setItems((prev) =>
        isEdit ? prev.map((n) => (n.id === saved.id ? saved : n)) : [saved, ...prev],
      );
      setForm(newsToForm(saved));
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
      const response = await fetch(`/api/v1/admin/news/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        setFeedback({ type: 'error', text: data?.error?.message ?? 'Failed to delete post.' });
        return;
      }

      setItems((prev) => prev.filter((n) => n.id !== deleteTarget.id));
      if (form.id === deleteTarget.id) {
        setDrawerOpen(false);
        setForm(emptyNewsForm());
      }
      setFeedback({ type: 'success', text: `Deleted "${deleteTarget.title}".` });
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

      <div className={cn('grid items-start gap-5', drawerOpen ? 'xl:grid-cols-[1fr_460px]' : '')}>
        {/* Left: Filters + Table */}
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
              <Input
                aria-label="Search posts"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title or slug..."
                className="pl-9"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { key: 'ALL', label: `All (${items.length})` },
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
              aria-label="Filter by category"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="h-10 rounded-md border border-zinc-300 bg-white px-3 text-xs font-medium text-zinc-900"
            >
              <option value="ALL">All Categories</option>
              {NEWS_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>

            <Button type="button" onClick={openNewDrawer}>
              <Plus className="h-4 w-4" />
              New Post
            </Button>
          </div>

          <div className="overflow-hidden rounded-xl border border-zinc-300 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-zinc-300 bg-zinc-100 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    <th className="px-4 py-2.5">Post &amp; Slug</th>
                    <th className="w-32 px-3 py-2.5">Category</th>
                    <th className="w-28 px-3 py-2.5">Status</th>
                    <th className="w-32 px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 text-sm">
                  {filteredItems.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-10 text-center text-sm text-zinc-500">
                        No news or event posts match your current filters.
                      </td>
                    </tr>
                  ) : (
                    filteredItems.map((item) => {
                      const isSelected = drawerOpen && form.id === item.id;
                      return (
                        <tr
                          key={item.id}
                          className={cn(
                            'transition-colors',
                            isSelected ? 'bg-zinc-100' : 'hover:bg-zinc-50',
                          )}
                        >
                          <td className="px-4 py-3">
                            <div className="flex flex-col">
                              <span className="font-semibold text-zinc-900">{item.title}</span>
                              <span className="text-[11px] text-zinc-500">/{item.slug}</span>
                            </div>
                          </td>
                          <td className="px-3 py-3">
                            <Badge variant="outline" className="border-zinc-400 text-zinc-700">
                              {item.type}
                            </Badge>
                          </td>
                          <td className="px-3 py-3">
                            <Badge
                              variant={item.status === 'PUBLISHED' ? 'secondary' : 'outline'}
                              className={
                                item.status === 'DRAFT' ? 'border-zinc-500 text-zinc-600' : ''
                              }
                            >
                              {item.status}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {item.status === 'PUBLISHED' ? (
                                <Link
                                  href={`/news/${item.slug}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={`View ${item.title} live`}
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
                                    title: item.title,
                                    slug: item.slug,
                                    type: item.type,
                                    eventDate: toDateInputValue(item.eventDate),
                                    eventLocation: item.eventLocation ?? '',
                                    excerpt: item.excerpt,
                                    bodyMarkdown: item.bodyMarkdown,
                                    imageUrl: item.imageUrl ?? '',
                                    imageAlt: item.imageAlt ?? '',
                                    status: item.status,
                                  });
                                }}
                                className="inline-flex items-center gap-1 rounded border border-zinc-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-900 hover:bg-zinc-100"
                              >
                                <Eye className="h-3 w-3" />
                                Preview
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditDrawer(item)}
                                className="rounded border border-zinc-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-900 hover:bg-zinc-100"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(item)}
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
                Showing {filteredItems.length} of {items.length} • DRAFT items are excluded from
                the public site
              </span>
            </div>
          </div>
        </div>

        {/* Right Slide-Over Editor */}
        {drawerOpen ? (
          <aside
            aria-label="Post Editor"
            className="flex flex-col gap-4 rounded-xl border border-zinc-500 bg-white p-5"
          >
            <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-zinc-900">
                  {form.id ? 'Edit Post' : 'New Post'}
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
                      type: form.type,
                      eventDate: form.eventDate,
                      eventLocation: form.eventLocation,
                      excerpt: form.excerpt,
                      bodyMarkdown: form.bodyMarkdown,
                      imageUrl: form.imageUrl,
                      imageAlt: form.imageAlt,
                      status: form.status,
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
                <Label htmlFor="news-title" className="text-xs font-semibold">
                  Title
                </Label>
                <Input
                  id="news-title"
                  value={form.title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="Spring Robotics Showcase"
                  aria-invalid={Boolean(fieldErrors.title)}
                  className={fieldErrors.title ? 'border-red-500' : undefined}
                  disabled={isSubmitting}
                />
                {fieldErrors.title ? (
                  <p className="text-xs font-medium text-red-700">{fieldErrors.title}</p>
                ) : null}
              </div>

              <div className="space-y-1">
                <Label htmlFor="news-slug" className="text-xs font-semibold">
                  Slug (Auto-generated • Unique)
                </Label>
                <Input
                  id="news-slug"
                  value={form.slug}
                  onChange={(e) => {
                    clearFieldError('slug');
                    setForm((prev) => ({ ...prev, slug: e.target.value, slugTouched: true }));
                  }}
                  placeholder="spring-robotics-showcase"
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
                  <Label htmlFor="news-type" className="text-xs font-semibold">
                    Category
                  </Label>
                  <select
                    id="news-type"
                    value={form.type}
                    onChange={(e) => {
                      clearFieldError('type');
                      setForm((prev) => ({ ...prev, type: e.target.value as NewsTypeValue }));
                    }}
                    disabled={isSubmitting}
                    className="flex h-10 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-900"
                  >
                    {NEWS_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.type ? (
                    <p className="text-xs font-medium text-red-700">{fieldErrors.type}</p>
                  ) : null}
                </div>

                <div className="space-y-1">
                  <Label htmlFor="news-event-date" className="text-xs font-semibold">
                    Event Date (Optional)
                  </Label>
                  <Input
                    id="news-event-date"
                    type="date"
                    value={form.eventDate}
                    onChange={(e) => {
                      clearFieldError('eventDate');
                      setForm((prev) => ({ ...prev, eventDate: e.target.value }));
                    }}
                    className={fieldErrors.eventDate ? 'border-red-500' : undefined}
                    disabled={isSubmitting}
                  />
                  {fieldErrors.eventDate ? (
                    <p className="text-xs font-medium text-red-700">{fieldErrors.eventDate}</p>
                  ) : null}
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="news-event-location" className="text-xs font-semibold">
                  Event Location (Optional)
                </Label>
                <Input
                  id="news-event-location"
                  value={form.eventLocation}
                  onChange={(e) => {
                    clearFieldError('eventLocation');
                    setForm((prev) => ({ ...prev, eventLocation: e.target.value }));
                  }}
                  placeholder="Discovery Campus — Main Makerspace Hall"
                  className={fieldErrors.eventLocation ? 'border-red-500' : undefined}
                  disabled={isSubmitting}
                />
                {fieldErrors.eventLocation ? (
                  <p className="text-xs font-medium text-red-700">{fieldErrors.eventLocation}</p>
                ) : null}
              </div>

              <div className="space-y-1">
                <Label htmlFor="news-excerpt" className="text-xs font-semibold">
                  Excerpt
                </Label>
                <Textarea
                  id="news-excerpt"
                  rows={2}
                  value={form.excerpt}
                  onChange={(e) => {
                    clearFieldError('excerpt');
                    setForm((prev) => ({ ...prev, excerpt: e.target.value }));
                  }}
                  placeholder="Short summary shown on the landing page card..."
                  aria-invalid={Boolean(fieldErrors.excerpt)}
                  className={fieldErrors.excerpt ? 'border-red-500' : undefined}
                  disabled={isSubmitting}
                />
                {fieldErrors.excerpt ? (
                  <p className="text-xs font-medium text-red-700">{fieldErrors.excerpt}</p>
                ) : null}
              </div>

              <div className="flex flex-col gap-2.5 rounded-lg border border-zinc-300 bg-zinc-100 p-3">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="news-image" className="text-xs font-semibold">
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
                    alt={form.imageAlt || form.title || 'Post Cover'}
                    placeholderLabel="Cover"
                    className="h-14 w-20 shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <Input
                      id="news-image"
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
                id="news-body"
                value={form.bodyMarkdown}
                onChange={(val) => {
                  clearFieldError('bodyMarkdown');
                  setForm((prev) => ({ ...prev, bodyMarkdown: val }));
                }}
                disabled={isSubmitting}
                error={fieldErrors.bodyMarkdown}
              />

              <label className="flex items-center gap-2 text-xs font-medium text-zinc-800">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(e) => setForm((prev) => ({ ...prev, isFeatured: e.target.checked }))}
                  disabled={isSubmitting}
                  className="h-4 w-4 rounded border-zinc-400"
                />
                Featured update on landing page
              </label>

              <FormErrorSummary
                message={drawerErrorMessage}
                fieldErrors={fieldErrors}
                fieldLabels={{
                  title: 'Title',
                  slug: 'Slug',
                  type: 'Category',
                  eventDate: 'Event Date',
                  eventLocation: 'Event Location',
                  excerpt: 'Excerpt',
                  bodyMarkdown: 'Body (Safe Markdown)',
                  imageUrl: 'Cover Image URL',
                  imageAlt: 'Cover Image Alt Text',
                }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 pt-3">
              {form.id ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isSubmitting}
                  onClick={() => {
                    const current = items.find((n) => n.id === form.id);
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
          aria-label="Confirm delete post"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-zinc-400 bg-white p-6">
            <h3 className="text-base font-bold text-zinc-900">Delete Post?</h3>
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
        defaultFolderSlug="news-events"
        title="Choose or Upload News Cover Image"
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
        title={`News Preview: ${previewTarget?.title.trim() || 'Untitled Post'}`}
        viewModes={[
          { id: 'card', label: 'Landing Card' },
          { id: 'detail', label: 'Detail Page' },
        ]}
        activeViewMode={previewMode}
        onViewModeChange={(mode) => setPreviewMode(mode as 'card' | 'detail')}
      >
        {(viewport) =>
          previewTarget ? (
            <NewsPreviewCanvas item={previewTarget} viewport={viewport} mode={previewMode} />
          ) : null
        }
      </ResponsivePreviewModal>
    </div>
  );
}
