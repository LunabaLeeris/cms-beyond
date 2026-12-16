'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { FormErrorSummary } from '@/components/shared/form-error-summary';
import { ResponsivePreviewModal } from '@/components/shared/responsive-preview-modal';
import {
  FaqOnlyPreviewCanvas,
  HeroOnlyPreviewCanvas,
  SiteHeroStatsPreviewCanvas,
} from '@/modules/admin/components/cms-preview-renderers';
import { MediaPickerModal } from '@/modules/media/components/media-picker-modal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import type { AdminCampusStatDTO, AdminSiteSettingsDTO } from '@/modules/settings/dal';
import { parseFaqItems, type FaqItem } from '@/modules/settings/faq-config';
import { parseHeroConfig, type HeroConfig } from '@/modules/settings/hero-config';
import { FaqEditorPanel } from './faq-editor-panel';
import { HeroStudioPanel } from './hero-studio-panel';

type SettingsTab = 'branding' | 'hero' | 'stats' | 'faq';

interface DraftStatRow {
  clientId: string;
  id?: string;
  value: string;
  label: string;
  description: string;
  isVisible: boolean;
}

interface SettingsFormState {
  schoolName: string;
  tagline: string;
  contactEmail: string;
  contactPhone: string;
  campusAddress: string;
  announcementEnabled: boolean;
  announcementText: string;
  announcementLinkLabel: string;
  announcementLinkUrl: string;
  heroEyebrow: string;
  heroHeadline: string;
  heroSubheadline: string;
  heroPrimaryCtaLabel: string;
  heroPrimaryCtaUrl: string;
  heroSecondaryCtaLabel: string;
  heroSecondaryCtaUrl: string;
  heroImageUrl: string;
  heroImageAlt: string;
  heroConfig: HeroConfig;
  aboutHeading: string;
  aboutBody: string;
  admissionsCtaLabel: string;
  admissionsCtaUrl: string;
  faqItems: FaqItem[];
  footerNote: string;
}

export interface SettingsEditorProps {
  initialSettings: AdminSiteSettingsDTO;
  initialStats: AdminCampusStatDTO[];
}

function toFormState(s: AdminSiteSettingsDTO): SettingsFormState {
  return {
    schoolName: s.schoolName,
    tagline: s.tagline,
    contactEmail: s.contactEmail,
    contactPhone: s.contactPhone ?? '',
    campusAddress: s.campusAddress ?? '',
    announcementEnabled: s.announcementEnabled,
    announcementText: s.announcementText ?? '',
    announcementLinkLabel: s.announcementLinkLabel ?? '',
    announcementLinkUrl: s.announcementLinkUrl ?? '',
    heroEyebrow: s.heroEyebrow ?? '',
    heroHeadline: s.heroHeadline,
    heroSubheadline: s.heroSubheadline,
    heroPrimaryCtaLabel: s.heroPrimaryCtaLabel,
    heroPrimaryCtaUrl: s.heroPrimaryCtaUrl,
    heroSecondaryCtaLabel: s.heroSecondaryCtaLabel ?? '',
    heroSecondaryCtaUrl: s.heroSecondaryCtaUrl ?? '',
    heroImageUrl: s.heroImageUrl ?? '',
    heroImageAlt: s.heroImageAlt ?? '',
    heroConfig: parseHeroConfig(s.heroConfig),
    aboutHeading: s.aboutHeading,
    aboutBody: s.aboutBody,
    admissionsCtaLabel: s.admissionsCtaLabel,
    admissionsCtaUrl: s.admissionsCtaUrl,
    faqItems: parseFaqItems(s.faqItems),
    footerNote: s.footerNote ?? '',
  };
}

function toDraftStats(stats: AdminCampusStatDTO[]): DraftStatRow[] {
  return [...stats]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((s) => ({
      clientId: s.id,
      id: s.id,
      value: s.value,
      label: s.label,
      description: s.description ?? '',
      isVisible: s.isVisible,
    }));
}

export function SettingsEditor({ initialSettings, initialStats }: SettingsEditorProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState<SettingsTab>('branding');
  const [form, setForm] = React.useState<SettingsFormState>(() => toFormState(initialSettings));
  const [savedForm, setSavedForm] = React.useState<SettingsFormState>(() =>
    toFormState(initialSettings),
  );
  const [stats, setStats] = React.useState<DraftStatRow[]>(() => toDraftStats(initialStats));
  const [savedStats, setSavedStats] = React.useState<DraftStatRow[]>(() =>
    toDraftStats(initialStats),
  );
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = React.useState(false);
  const [mediaPickerTarget, setMediaPickerTarget] = React.useState<'featured' | 'background' | null>(
    null,
  );
  const [previewMode, setPreviewMode] = React.useState<'site' | 'hero' | 'faq' | null>(null);
  const [feedback, setFeedback] = React.useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const isSettingsDirty = JSON.stringify(form) !== JSON.stringify(savedForm);
  const isStatsDirty = JSON.stringify(stats) !== JSON.stringify(savedStats);
  const isDirty = isSettingsDirty || isStatsDirty;

  function updateField<K extends keyof SettingsFormState>(key: K, value: SettingsFormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => {
      if (!(key in prev)) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
    setFeedback(null);
  }

  function updateHeroConfig(patch: Partial<HeroConfig>) {
    setForm((prev) => ({
      ...prev,
      heroConfig: {
        ...prev.heroConfig,
        ...patch,
      },
    }));
    setFeedback(null);
  }

  function addStatRow() {
    if (stats.length >= 12) return;
    setStats((prev) => [
      ...prev,
      {
        clientId: `new-${Date.now()}-${prev.length}`,
        value: '',
        label: '',
        description: '',
        isVisible: true,
      },
    ]);
    setFeedback(null);
  }

  function updateStatRow(
    clientId: string,
    field: 'value' | 'label' | 'description' | 'isVisible',
    value: string | boolean,
  ) {
    setStats((prev) =>
      prev.map((row) => (row.clientId === clientId ? { ...row, [field]: value } : row)),
    );
    setFeedback(null);
  }

  function moveStatRow(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= stats.length) return;
    setStats((prev) => {
      const next = [...prev];
      const current = next[index]!;
      next[index] = next[target]!;
      next[target] = current;
      return next;
    });
    setFeedback(null);
  }

  function deleteStatRow(clientId: string) {
    setStats((prev) => prev.filter((row) => row.clientId !== clientId));
    setFeedback(null);
  }

  function handleReset() {
    setForm(savedForm);
    setStats(savedStats);
    setFieldErrors({});
    setFeedback(null);
  }

  async function handleSave() {
    setIsSaving(true);
    setFeedback(null);
    setFieldErrors({});

    try {
      let nextSavedForm = savedForm;
      let nextSavedStats = savedStats;

      if (isSettingsDirty) {
        const res = await fetch('/api/v1/admin/settings', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            schoolName: form.schoolName,
            tagline: form.tagline,
            contactEmail: form.contactEmail,
            contactPhone: form.contactPhone.trim() || null,
            campusAddress: form.campusAddress.trim() || null,
            announcementEnabled: form.announcementEnabled,
            announcementText: form.announcementText.trim() || null,
            announcementLinkLabel: form.announcementLinkLabel.trim() || null,
            announcementLinkUrl: form.announcementLinkUrl.trim(),
            heroEyebrow: form.heroEyebrow.trim() || null,
            heroHeadline: form.heroHeadline,
            heroSubheadline: form.heroSubheadline,
            heroPrimaryCtaLabel: form.heroPrimaryCtaLabel,
            heroPrimaryCtaUrl: form.heroPrimaryCtaUrl,
            heroSecondaryCtaLabel: form.heroSecondaryCtaLabel.trim() || null,
            heroSecondaryCtaUrl: form.heroSecondaryCtaUrl.trim(),
            heroImageUrl: form.heroImageUrl.trim(),
            heroImageAlt: form.heroImageAlt.trim() || null,
            heroConfig: {
              ...form.heroConfig,
              bgImageUrl: form.heroConfig.bgImageUrl?.trim() || null,
            },
            aboutHeading: form.aboutHeading,
            aboutBody: form.aboutBody,
            admissionsCtaLabel: form.admissionsCtaLabel,
            admissionsCtaUrl: form.admissionsCtaUrl,
            faqItems: form.faqItems.map((item) => ({
              id: item.id,
              category: item.category.trim(),
              question: item.question.trim(),
              answer: item.answer.trim(),
            })),
            footerNote: form.footerNote.trim() || null,
          }),
        });

        const payload = (await res.json().catch(() => null)) as {
          settings?: AdminSiteSettingsDTO;
          error?: { message?: string; details?: Array<{ field: string; message: string }> };
        } | null;

        if (!res.ok || !payload?.settings) {
          const nextErrors: Record<string, string> = {};
          for (const d of payload?.error?.details ?? []) {
            nextErrors[d.field] = d.message;
          }
          setFieldErrors(nextErrors);
          setFeedback({
            type: 'error',
            text: payload?.error?.message ?? 'Failed to save site settings.',
          });
          return;
        }

        nextSavedForm = toFormState(payload.settings);
        setForm(nextSavedForm);
        setSavedForm(nextSavedForm);
      }

      if (isStatsDirty) {
        const res = await fetch('/api/v1/admin/stats', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            stats: stats.map((row, idx) => ({
              ...(row.id ? { id: row.id } : {}),
              value: row.value,
              label: row.label,
              description: row.description.trim() || null,
              isVisible: row.isVisible,
              sortOrder: idx,
            })),
          }),
        });

        const payload = (await res.json().catch(() => null)) as {
          stats?: AdminCampusStatDTO[];
          error?: { message?: string; details?: Array<{ field: string; message: string }> };
        } | null;

        if (!res.ok || !payload?.stats) {
          const nextErrors: Record<string, string> = {};
          for (const d of payload?.error?.details ?? []) {
            nextErrors[d.field] = d.message;
          }
          setFieldErrors(nextErrors);
          setFeedback({
            type: 'error',
            text: payload?.error?.message ?? 'Failed to save campus stats.',
          });
          return;
        }

        nextSavedStats = toDraftStats(payload.stats);
        setStats(nextSavedStats);
        setSavedStats(nextSavedStats);
      }

      setFeedback({
        type: 'success',
        text: 'Site settings saved and published live to /.',
      });
      router.refresh();
    } catch {
      setFeedback({
        type: 'error',
        text: 'Unable to reach the server. Please try again.',
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Tab Bar + Admin Badge */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3.5">
        <div role="tablist" aria-label="Site settings sections" className="flex flex-wrap gap-2">
          {(
            [
              { id: 'branding', label: '1. Branding & Banner' },
              { id: 'hero', label: '2. Hero Content' },
              { id: 'stats', label: '3. Campus Stats' },
              { id: 'faq', label: '4. FAQ' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={
                  active
                    ? 'rounded-full bg-[#040A38] px-4 py-1.5 text-xs font-semibold text-white transition-colors'
                    : 'rounded-full border border-[#E2E8F0] bg-white px-4 py-1.5 text-xs font-semibold text-[#4B5563] transition-colors hover:border-[#040A38] hover:text-[#040A38]'
                }
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 rounded-full border-[#CBD5E1] bg-white px-4 text-xs font-semibold text-[#040A38] hover:border-[#040A38] hover:bg-[#F4F6FA]"
            onClick={() => setPreviewMode('site')}
          >
            <Eye className="h-3.5 w-3.5" />
            Preview Site &amp; Hero
          </Button>
          <Badge variant="default" className="font-mono text-[10px] uppercase tracking-[0.06em]">
            ADMIN ONLY
          </Badge>
        </div>
      </div>

      {/* Feedback Banner */}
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

      {/* Tab 1: Branding & Announcement Bar */}
      {activeTab === 'branding' ? (
        <div className="flex flex-col gap-5 rounded-xl border border-zinc-300 bg-white p-6">
          <h2 className="text-base font-bold text-zinc-900">1. Site Branding &amp; Announcement Bar</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="schoolName" className="text-xs font-semibold">
                School Name
              </Label>
              <Input
                id="schoolName"
                value={form.schoolName}
                onChange={(e) => updateField('schoolName', e.target.value)}
                disabled={isSaving}
              />
              {fieldErrors.schoolName ? (
                <p className="text-xs font-medium text-red-700">{fieldErrors.schoolName}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tagline" className="text-xs font-semibold">
                Tagline
              </Label>
              <Input
                id="tagline"
                value={form.tagline}
                onChange={(e) => updateField('tagline', e.target.value)}
                disabled={isSaving}
              />
              {fieldErrors.tagline ? (
                <p className="text-xs font-medium text-red-700">{fieldErrors.tagline}</p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="contactEmail" className="text-xs font-semibold">
                Contact Email
              </Label>
              <Input
                id="contactEmail"
                type="email"
                value={form.contactEmail}
                onChange={(e) => updateField('contactEmail', e.target.value)}
                disabled={isSaving}
              />
              {fieldErrors.contactEmail ? (
                <p className="text-xs font-medium text-red-700">{fieldErrors.contactEmail}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="contactPhone" className="text-xs font-semibold">
                Contact Phone
              </Label>
              <Input
                id="contactPhone"
                value={form.contactPhone}
                onChange={(e) => updateField('contactPhone', e.target.value)}
                placeholder="(555) 204-8890"
                disabled={isSaving}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="campusAddress" className="text-xs font-semibold">
                Campus Address
              </Label>
              <Input
                id="campusAddress"
                value={form.campusAddress}
                onChange={(e) => updateField('campusAddress', e.target.value)}
                placeholder="420 Innovation Way"
                disabled={isSaving}
              />
            </div>
          </div>

          {/* Announcement Bar Card */}
          <div className="flex flex-col gap-3.5 rounded-lg border border-zinc-300 bg-zinc-100 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-bold text-zinc-900">Top Announcement Bar</span>
              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-600">
                  {form.announcementEnabled ? 'Enabled' : 'Disabled'}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={form.announcementEnabled}
                  aria-label="Enable top announcement bar"
                  disabled={isSaving}
                  onClick={() => updateField('announcementEnabled', !form.announcementEnabled)}
                  className={cn(
                    'inline-flex h-6 w-11 items-center rounded-full p-0.5 transition-colors',
                    form.announcementEnabled
                      ? 'justify-end bg-zinc-900'
                      : 'justify-start border border-zinc-400 bg-zinc-200',
                  )}
                >
                  <span className="h-5 w-5 rounded-full bg-white" />
                </button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5 sm:col-span-1">
                <Label htmlFor="announcementText" className="text-xs font-semibold">
                  Banner Message
                </Label>
                <Input
                  id="announcementText"
                  value={form.announcementText}
                  onChange={(e) => updateField('announcementText', e.target.value)}
                  disabled={isSaving}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="announcementLinkLabel" className="text-xs font-semibold">
                  Banner Link Label
                </Label>
                <Input
                  id="announcementLinkLabel"
                  value={form.announcementLinkLabel}
                  onChange={(e) => updateField('announcementLinkLabel', e.target.value)}
                  placeholder="Learn More"
                  disabled={isSaving}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="announcementLinkUrl" className="text-xs font-semibold">
                  Banner CTA URL (https:// or / only)
                </Label>
                <Input
                  id="announcementLinkUrl"
                  value={form.announcementLinkUrl}
                  onChange={(e) => updateField('announcementLinkUrl', e.target.value)}
                  placeholder="/news/spring-open-house-2026"
                  disabled={isSaving}
                />
                {fieldErrors.announcementLinkUrl ? (
                  <p className="text-xs font-medium text-red-700">
                    {fieldErrors.announcementLinkUrl}
                  </p>
                ) : null}
              </div>
            </div>
          </div>

          {/* About & Admissions CTA */}
          <div className="grid gap-4 border-t border-zinc-200 pt-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="aboutHeading" className="text-xs font-semibold">
                About &amp; Mission Heading
              </Label>
              <Input
                id="aboutHeading"
                value={form.aboutHeading}
                onChange={(e) => updateField('aboutHeading', e.target.value)}
                disabled={isSaving}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="aboutBody" className="text-xs font-semibold">
                About Description
              </Label>
              <Textarea
                id="aboutBody"
                value={form.aboutBody}
                onChange={(e) => updateField('aboutBody', e.target.value)}
                disabled={isSaving}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admissionsCtaLabel" className="text-xs font-semibold">
                Admissions CTA Label
              </Label>
              <Input
                id="admissionsCtaLabel"
                value={form.admissionsCtaLabel}
                onChange={(e) => updateField('admissionsCtaLabel', e.target.value)}
                disabled={isSaving}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admissionsCtaUrl" className="text-xs font-semibold">
                Admissions CTA URL (https://, /, or #)
              </Label>
              <Input
                id="admissionsCtaUrl"
                value={form.admissionsCtaUrl}
                onChange={(e) => updateField('admissionsCtaUrl', e.target.value)}
                disabled={isSaving}
              />
              {fieldErrors.admissionsCtaUrl ? (
                <p className="text-xs font-medium text-red-700">{fieldErrors.admissionsCtaUrl}</p>
              ) : null}
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="footerNote" className="text-xs font-semibold">
                Footer Note
              </Label>
              <Input
                id="footerNote"
                value={form.footerNote}
                onChange={(e) => updateField('footerNote', e.target.value)}
                disabled={isSaving}
              />
            </div>
          </div>
        </div>
      ) : null}

      {/* Tab 2: Hero Content (Hero Studio) */}
      {activeTab === 'hero' ? (
        <HeroStudioPanel
          values={{
            schoolName: form.schoolName,
            heroEyebrow: form.heroEyebrow,
            heroHeadline: form.heroHeadline,
            heroSubheadline: form.heroSubheadline,
            heroPrimaryCtaLabel: form.heroPrimaryCtaLabel,
            heroPrimaryCtaUrl: form.heroPrimaryCtaUrl,
            heroSecondaryCtaLabel: form.heroSecondaryCtaLabel,
            heroSecondaryCtaUrl: form.heroSecondaryCtaUrl,
            heroImageUrl: form.heroImageUrl,
            heroImageAlt: form.heroImageAlt,
            heroConfig: form.heroConfig,
          }}
          fieldErrors={fieldErrors}
          disabled={isSaving}
          onFieldChange={(key, value) => updateField(key, value)}
          onConfigChange={updateHeroConfig}
          onOpenFeaturedMediaPicker={() => setMediaPickerTarget('featured')}
          onOpenBgMediaPicker={() => setMediaPickerTarget('background')}
          onOpenHeroPreview={() => setPreviewMode('hero')}
        />
      ) : null}

      {/* Tab 3: Campus Stats */}
      {activeTab === 'stats' ? (
        <div className="flex flex-col gap-4 rounded-xl border border-zinc-300 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-zinc-900">3. Campus Key Metrics / Stats</h2>
              <p className="text-xs text-zinc-500">
                Add, edit, toggle, reorder, or remove metrics shown in the Campus Stats strip.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addStatRow}
              disabled={isSaving || stats.length >= 12}
            >
              <Plus className="h-4 w-4" />
              Add Stat
            </Button>
          </div>

          {stats.length === 0 ? (
            <div className="rounded-lg border border-dashed border-zinc-300 bg-zinc-50 p-8 text-center text-sm text-zinc-500">
              No campus metrics configured. Click &ldquo;Add Stat&rdquo; to add one.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {stats.map((row, idx) => (
                <div
                  key={row.clientId}
                  className="flex flex-col gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F4F6FA] p-3.5"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <Input
                      aria-label={`Stat ${idx + 1} value`}
                      value={row.value}
                      onChange={(e) => updateStatRow(row.clientId, 'value', e.target.value)}
                      placeholder="98%"
                      className="w-28 bg-white font-bold"
                      disabled={isSaving}
                    />
                    <Input
                      aria-label={`Stat ${idx + 1} label`}
                      value={row.label}
                      onChange={(e) => updateStatRow(row.clientId, 'label', e.target.value)}
                      placeholder="Parent Satisfaction"
                      className="min-w-[180px] flex-1 bg-white"
                      disabled={isSaving}
                    />

                    <button
                      type="button"
                      role="switch"
                      aria-checked={row.isVisible}
                      aria-label={`Toggle stat ${idx + 1} visibility`}
                      disabled={isSaving}
                      onClick={() => updateStatRow(row.clientId, 'isVisible', !row.isVisible)}
                      className={cn(
                        'inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors',
                        row.isVisible
                          ? 'justify-end bg-[#040A38]'
                          : 'justify-start border border-[#CBD5E1] bg-slate-200',
                      )}
                    >
                      <span className="h-5 w-5 rounded-full bg-white" />
                    </button>

                    <button
                      type="button"
                      aria-label={`Move stat ${idx + 1} up`}
                      disabled={idx === 0 || isSaving}
                      onClick={() => moveStatRow(idx, -1)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#040A38] hover:bg-slate-50 disabled:opacity-40"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      aria-label={`Move stat ${idx + 1} down`}
                      disabled={idx === stats.length - 1 || isSaving}
                      onClick={() => moveStatRow(idx, 1)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#040A38] hover:bg-slate-50 disabled:opacity-40"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      aria-label={`Delete stat ${idx + 1}`}
                      onClick={() => deleteStatRow(row.clientId)}
                      disabled={isSaving}
                      className="bg-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </Button>
                  </div>

                  <Input
                    aria-label={`Stat ${idx + 1} description`}
                    value={row.description}
                    onChange={(e) => updateStatRow(row.clientId, 'description', e.target.value)}
                    placeholder="Short supporting description shown beneath the metric on the starry metrics strip..."
                    className="h-9 bg-white text-xs text-[#4B5563]"
                    disabled={isSaving}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* Tab 4: Frequently Asked Questions */}
      {activeTab === 'faq' ? (
        <FaqEditorPanel
          items={form.faqItems}
          savedItems={savedForm.faqItems}
          disabled={isSaving}
          onChange={(nextItems) => updateField('faqItems', nextItems)}
          onOpenPreview={() => setPreviewMode('faq')}
        />
      ) : null}

      {/* Validation Error Summary near Save Bar */}
      {feedback?.type === 'error' || Object.keys(fieldErrors).length > 0 ? (
        <FormErrorSummary
          message={feedback?.type === 'error' ? feedback.text : null}
          fieldErrors={fieldErrors}
        />
      ) : null}

      {/* Bottom Save Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white px-5 py-3.5 shadow-xs">
        <p className="text-xs font-medium text-[#4B5563]">
          {isDirty
            ? 'Unsaved changes across site settings, campus stats, or FAQ. Click Save & Publish Live to apply.'
            : 'All URLs are validated (https://, http://, /, or #) and every save is recorded in the Audit Log.'}
        </p>

        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={handleReset}
            disabled={isSaving || !isDirty}
            className="h-9 rounded-full border-[#CBD5E1] bg-white px-4 text-xs font-semibold text-[#040A38] hover:border-[#040A38]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            disabled={isSaving || !isDirty}
            className="h-9 rounded-full bg-[#2ED45A] px-5 text-xs font-bold text-[#040A38] hover:bg-[#25BA4D]"
          >
            {isSaving ? 'Saving...' : 'Save & Publish Live'}
          </Button>
        </div>
      </div>

      <MediaPickerModal
        open={mediaPickerTarget !== null}
        onClose={() => setMediaPickerTarget(null)}
        defaultFolderSlug="hero-banners"
        title={
          mediaPickerTarget === 'background'
            ? 'Choose or Upload Hero Background Image'
            : 'Choose or Upload Hero Featured Image'
        }
        initialUrl={
          mediaPickerTarget === 'background'
            ? (form.heroConfig.bgImageUrl ?? '')
            : form.heroImageUrl
        }
        initialAltText={mediaPickerTarget === 'background' ? '' : form.heroImageAlt}
        onSelect={({ url, altText }) => {
          if (mediaPickerTarget === 'background') {
            updateHeroConfig({ bgType: 'IMAGE', bgImageUrl: url });
          } else {
            updateField('heroImageUrl', url);
            updateField('heroImageAlt', altText);
          }
        }}
      />

      <ResponsivePreviewModal
        open={previewMode !== null}
        onClose={() => setPreviewMode(null)}
        title={
          previewMode === 'hero'
            ? 'Hero Studio Responsive Preview'
            : previewMode === 'faq'
              ? 'FAQ Accordion Responsive Preview'
              : 'Site Branding, Hero, Stats & FAQ Preview'
        }
        subtitle={
          previewMode === 'hero'
            ? 'Live Desktop (1200px), Tablet (768px), and Mobile (390px) preview of your Hero layout, background, and animated canvas'
            : previewMode === 'faq'
              ? 'Click any draft question below to test expand/collapse across Desktop, Tablet, and Mobile'
              : 'Reflects your live unsaved edits across Branding, Hero Content, Campus Stats, and FAQ'
        }
      >
        {(viewport) =>
          previewMode === 'hero' ? (
            <HeroOnlyPreviewCanvas settings={form} viewport={viewport} />
          ) : previewMode === 'faq' ? (
            <FaqOnlyPreviewCanvas items={form.faqItems} viewport={viewport} />
          ) : (
            <SiteHeroStatsPreviewCanvas
              settings={form}
              stats={stats}
              viewport={viewport}
            />
          )
        }
      </ResponsivePreviewModal>
    </div>
  );
}
