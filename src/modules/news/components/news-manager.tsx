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

  const isEditorOccluded = Boolean(mediaPickerOpen || previewTarget || deleteTarget);

  return (
    <div className="flex flex-col gap-5">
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

      {/* Full-Width News & Events Workspace */}
      <div className="flex min-w-0 flex-col gap-4">
        {/* Filter & Action Toolbar */}
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-3.5 shadow-xs">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#64748B]" />
            <Input
              aria-label="Search posts"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title or slug..."
              className="h-9 rounded-xl border-[#CBD5E1] bg-[#F8FAFC] pl-9 text-sm text-[#040A38] placeholder:text-[#64748B] focus-visible:bg-white focus-visible:ring-[#040A38]/20"
            />
          </div>

          <CmsSegmentedControl
            ariaLabel="Filter posts by status"
            size="sm"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { id: 'ALL', label: `All (${items.length})` },
              { id: 'PUBLISHED', label: `Published (${publishedCount})` },
              { id: 'DRAFT', label: `Draft (${draftCount})` },
            ]}
          />

          <select
            aria-label="Filter by category"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-9 rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#040A38] transition-colors focus:border-[#040A38] focus:outline-none focus:ring-2 focus:ring-[#040A38]/15"
          >
            <option value="ALL">All Categories</option>
            {NEWS_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>

          <Button
            type="button"
            onClick={openNewDrawer}
            className="h-9 rounded-full bg-[#040A38] px-4 text-xs font-semibold text-white hover:bg-[#0B1554]"
          >
            <Plus className="h-4 w-4" />
            New Post
          </Button>
        </div>

        {/* Posts Table */}
        <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#4B5563]">
                  <th className="px-5 py-3">Post &amp; Slug</th>
                  <th className="w-40 px-3 py-3">Category</th>
                  <th className="w-32 px-3 py-3">Status</th>
                  <th className="w-56 px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-sm">
                {filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-12 text-center text-sm text-[#4B5563]">
                      No news or event posts match your current filters.
                    </td>
                  </tr>
                ) : (
                  filteredItems.map((item) => {
                    const isSelected = drawerOpen && form.id === item.id;
                    const dateLabel = toDateInputValue(item.eventDate);
                    return (
                      <tr
                        key={item.id}
                        className={cn(
                          'transition-colors',
                          isSelected ? 'bg-[#ECFDF5]/50' : 'hover:bg-[#F8FAFC]',
                        )}
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3.5">
                            <SafeImage
                              src={item.imageUrl}
                              alt={item.imageAlt || item.title}
                              placeholderLabel={item.type}
                              className="h-11 w-16 shrink-0 rounded-lg border border-[#E2E8F0] object-cover"
                            />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-[#040A38]">{item.title}</span>
                                {item.isFeatured ? (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-[#DDF0FF] px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.06em] text-[#040A38]">
                                    <Sparkles className="h-2.5 w-2.5" />
                                    Featured
                                  </span>
                                ) : null}
                              </div>
                              <span className="block truncate font-mono text-[11px] text-[#64748B]">
                                /{item.slug}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3.5">
                          <div className="flex flex-col items-start gap-1">
                            <span className="inline-flex items-center rounded-full border border-[#E2E8F0] bg-[#F4F6FA] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-[#040A38]">
                              {item.type}
                            </span>
                            {dateLabel ? (
                              <span className="font-mono text-[11px] text-[#64748B]">
                                {dateLabel}
                              </span>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-3 py-3.5">
                          <Badge
                            variant={item.status === 'PUBLISHED' ? 'success' : 'warning'}
                            className="font-mono text-[10px] uppercase tracking-[0.06em]"
                          >
                            {item.status}
                          </Badge>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {item.status === 'PUBLISHED' ? (
                              <Link
                                href={`/news/${item.slug}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`View ${item.title} live`}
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
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-semibold text-[#040A38] transition-colors hover:border-[#040A38] hover:bg-[#F4F6FA]"
                            >
                              <Eye className="h-3.5 w-3.5 text-[#4B5563]" />
                              Preview
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditDrawer(item)}
                              className="inline-flex h-8 items-center rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#040A38] transition-colors hover:border-[#040A38] hover:bg-[#040A38] hover:text-white"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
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
              Showing {filteredItems.length} of {items.length} &bull; DRAFT items are excluded from
              the public site
            </span>
          </div>
        </div>
      </div>

      {/* Centered Post Editor Modal */}
      <CmsModal
        open={drawerOpen}
        onClose={() => {
          if (!isSubmitting) setDrawerOpen(false);
        }}
        title={form.id ? 'Edit Post' : 'New Post'}
        subtitle="Publish campus news, workshops, open houses, and community announcements."
        ariaLabel="Post Editor"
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
          {/* Core Details */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="news-title" className="text-xs font-semibold text-[#040A38]">
                Title
              </Label>
              <Input
                id="news-title"
                value={form.title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="Spring Robotics Showcase"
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
              <Label htmlFor="news-slug" className="text-xs font-semibold text-[#040A38]">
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
              <Label htmlFor="news-type" className="text-xs font-semibold text-[#040A38]">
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
                className="flex h-10 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm text-[#040A38] focus:border-[#040A38] focus:outline-none focus:ring-2 focus:ring-[#040A38]/15"
              >
                {NEWS_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
              {fieldErrors.type ? (
                <p className="text-xs font-medium text-[#991B1B]">{fieldErrors.type}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="news-event-date" className="text-xs font-semibold text-[#040A38]">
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
                className={cn(
                  'rounded-xl border-[#CBD5E1] text-sm text-[#040A38]',
                  fieldErrors.eventDate && 'border-[#EF4444]',
                )}
                disabled={isSubmitting}
              />
              {fieldErrors.eventDate ? (
                <p className="text-xs font-medium text-[#991B1B]">{fieldErrors.eventDate}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="news-event-location" className="text-xs font-semibold text-[#040A38]">
                Event Location (Optional)
              </Label>
              <Input
                id="news-event-location"
                value={form.eventLocation}
                onChange={(e) => {
                  clearFieldError('eventLocation');
                  setForm((prev) => ({ ...prev, eventLocation: e.target.value }));
                }}
                placeholder="Discovery Campus — Main Hall"
                className={cn(
                  'rounded-xl border-[#CBD5E1] text-sm text-[#040A38]',
                  fieldErrors.eventLocation && 'border-[#EF4444]',
                )}
                disabled={isSubmitting}
              />
              {fieldErrors.eventLocation ? (
                <p className="text-xs font-medium text-[#991B1B]">{fieldErrors.eventLocation}</p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="news-excerpt" className="text-xs font-semibold text-[#040A38]">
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
              className={cn(
                'rounded-xl border-[#CBD5E1] text-sm text-[#040A38]',
                fieldErrors.excerpt && 'border-[#EF4444]',
              )}
              disabled={isSubmitting}
            />
            {fieldErrors.excerpt ? (
              <p className="text-xs font-medium text-[#991B1B]">{fieldErrors.excerpt}</p>
            ) : null}
          </div>

          {/* Cover Image */}
          <div className="flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-[#F4F6FA] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label htmlFor="news-image" className="text-xs font-bold text-[#040A38]">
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
                alt={form.imageAlt || form.title || 'Post Cover'}
                placeholderLabel="Cover"
                className="h-16 w-24 shrink-0 rounded-lg border border-[#E2E8F0] object-cover"
              />
              <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
                <Input
                  id="news-image"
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
            id="news-body"
            value={form.bodyMarkdown}
            onChange={(val) => {
              clearFieldError('bodyMarkdown');
              setForm((prev) => ({ ...prev, bodyMarkdown: val }));
            }}
            disabled={isSubmitting}
            error={fieldErrors.bodyMarkdown}
          />

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-xs font-semibold text-[#040A38] transition-colors hover:border-[#CBD5E1]">
            <input
              type="checkbox"
              checked={form.isFeatured}
              onChange={(e) => setForm((prev) => ({ ...prev, isFeatured: e.target.checked }))}
              disabled={isSubmitting}
              className="h-4 w-4 rounded border-[#CBD5E1] accent-[#040A38]"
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
      </CmsModal>

      {/* Delete Confirmation Modal */}
      <CmsModal
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!isSubmitting) setDeleteTarget(null);
        }}
        title="Delete Post?"
        ariaLabel="Confirm delete post"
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
