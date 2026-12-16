'use client';

import * as React from 'react';
import {
  ArrowLeftRight,
  Eye,
  Image as ImageIcon,
  Monitor,
  Smartphone,
  Sparkles,
  Tablet,
} from 'lucide-react';
import type { PreviewViewport } from '@/components/shared/responsive-preview-modal';
import { SafeImage } from '@/components/shared/safe-image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { HeroSection } from '@/modules/public/components/hero-section';
import {
  HERO_COLOR_SWATCHES,
  type HeroBgEffect,
  type HeroBottomDivider,
  type HeroConfig,
  type HeroHeadlineScale,
  type HeroHeight,
  type HeroImageStyle,
  type HeroSlot,
  type HeroTextAlign,
  type HeroTextTone,
} from '@/modules/settings/hero-config';

export interface HeroStudioValues {
  schoolName: string;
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
}

export interface HeroStudioPanelProps {
  values: HeroStudioValues;
  fieldErrors: Record<string, string>;
  disabled: boolean;
  onFieldChange: <K extends Exclude<keyof HeroStudioValues, 'heroConfig' | 'schoolName'>>(
    key: K,
    value: string,
  ) => void;
  onConfigChange: (patch: Partial<HeroConfig>) => void;
  onOpenFeaturedMediaPicker: () => void;
  onOpenBgMediaPicker: () => void;
  onOpenHeroPreview: () => void;
}

const HEIGHT_OPTIONS: Array<{ value: HeroHeight; label: string; hint: string }> = [
  { value: 'COMPACT', label: 'Compact', hint: 'Tight band' },
  { value: 'STANDARD', label: 'Standard', hint: '~600px' },
  { value: 'FULLSCREEN', label: 'Full Screen', hint: '100vh' },
];

const SLOT_OPTIONS: Array<{ value: HeroSlot; label: string }> = [
  { value: 'TEXT', label: 'Text & CTAs' },
  { value: 'IMAGE', label: 'Featured Image' },
  { value: 'NONE', label: 'Empty (Show Background)' },
];

const IMAGE_STYLE_OPTIONS: Array<{ value: HeroImageStyle; label: string }> = [
  { value: 'BORDERED', label: 'Bordered' },
  { value: 'BORDERLESS', label: 'Borderless' },
  { value: 'FLOATING', label: 'Floating' },
  { value: 'CIRCLE', label: 'Circle' },
];

const EFFECT_OPTIONS: Array<{ value: HeroBgEffect; label: string }> = [
  { value: 'NONE', label: 'None' },
  { value: 'STARFIELD', label: 'Starfield (Flicker)' },
  { value: 'CONSTELLATION', label: 'Constellation' },
  { value: 'ORBIT_GRID', label: 'Orbit Grid' },
  { value: 'SPACE_GLOW', label: 'Space Glow' },
];

const DIVIDER_OPTIONS: Array<{ value: HeroBottomDivider; label: string }> = [
  { value: 'NONE', label: 'Flat' },
  { value: 'WAVE', label: 'Wave' },
  { value: 'LAYERED_WAVE', label: 'Layered Wave' },
  { value: 'CURVE', label: 'Curve' },
  { value: 'SLANT', label: 'Slant' },
];

export function HeroStudioPanel({
  values,
  fieldErrors,
  disabled,
  onFieldChange,
  onConfigChange,
  onOpenFeaturedMediaPicker,
  onOpenBgMediaPicker,
  onOpenHeroPreview,
}: HeroStudioPanelProps) {
  const [miniViewport, setMiniViewport] = React.useState<PreviewViewport>('desktop');
  const subheadlineRef = React.useRef<HTMLTextAreaElement | null>(null);
  const { heroConfig } = values;

  function handleWrapTwinkle() {
    const el = subheadlineRef.current;
    const current = values.heroSubheadline;

    if (!el) {
      onFieldChange('heroSubheadline', `${current} <twinkle>word</twinkle>`.trim());
      return;
    }

    const start = el.selectionStart ?? current.length;
    const end = el.selectionEnd ?? current.length;
    const selected = current.slice(start, end);

    if (selected.trim().length > 0) {
      const wrapped = `<twinkle>${selected}</twinkle>`;
      const next = `${current.slice(0, start)}${wrapped}${current.slice(end)}`;
      onFieldChange('heroSubheadline', next);
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(start, start + wrapped.length);
      });
      return;
    }

    const inserted = '<twinkle>sparkle</twinkle>';
    const next = `${current.slice(0, start)}${inserted}${current.slice(end)}`;
    onFieldChange('heroSubheadline', next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + 9, start + 16);
    });
  }

  const hasImageSlotActive =
    heroConfig.leftSlot === 'IMAGE' || heroConfig.rightSlot === 'IMAGE';

  function handleColumnsChange(columns: 1 | 2) {
    if (columns === 1) {
      onConfigChange({
        columns: 1,
        leftSlot: heroConfig.leftSlot === 'NONE' ? 'TEXT' : heroConfig.leftSlot,
        rightSlot: heroConfig.rightSlot === 'IMAGE' ? 'IMAGE' : 'NONE',
      });
    } else {
      onConfigChange({ columns: 2 });
    }
  }

  function handleSwapColumns() {
    onConfigChange({
      leftSlot: heroConfig.rightSlot,
      rightSlot: heroConfig.leftSlot,
    });
  }

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(360px,0.85fr)]">
      {/* LEFT: Structured Hero Studio Controls */}
      <div className="flex flex-col gap-5">
        {/* 1. Hero Layout & Typography */}
        <section className="flex flex-col gap-5 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F1F5F9] pb-4">
            <div>
              <h2 className="text-base font-bold tracking-tight text-[#040A38]">
                1. Hero Layout &amp; Typography
              </h2>
              <p className="mt-0.5 text-xs text-[#4B5563]">
                Configure viewport height, column structure, text alignment, and image frame style.
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-9 rounded-full border-[#CBD5E1] bg-white px-4 text-xs font-semibold text-[#040A38] hover:border-[#040A38] hover:bg-[#F4F6FA]"
              onClick={onOpenHeroPreview}
            >
              <Eye className="h-3.5 w-3.5" />
              Preview Hero (Desktop / Tablet / Mobile)
            </Button>
          </div>

          {/* Row 1: Viewport Height + Column Count */}
          <div className="grid gap-4 sm:grid-cols-[1.5fr_1fr]">
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[#040A38]">Viewport Height</span>
              <div
                role="group"
                aria-label="Viewport Height"
                className="grid grid-cols-3 gap-1 rounded-xl border border-[#E2E8F0] bg-[#F4F6FA] p-1"
              >
                {HEIGHT_OPTIONS.map((opt) => {
                  const active = heroConfig.height === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={disabled}
                      aria-pressed={active}
                      onClick={() => onConfigChange({ height: opt.value })}
                      className={cn(
                        'flex flex-col items-center justify-center rounded-lg px-2 py-1.5 text-center transition-colors',
                        active
                          ? 'bg-[#040A38] text-white shadow-xs'
                          : 'text-[#4B5563] hover:bg-white hover:text-[#040A38]',
                      )}
                    >
                      <span className="text-xs font-semibold leading-tight">{opt.label}</span>
                      <span
                        className={cn(
                          'font-mono text-[10px] leading-tight',
                          active ? 'text-white/75' : 'text-[#64748B]',
                        )}
                      >
                        {opt.hint}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[#040A38]">Columns</span>
              <div
                role="group"
                aria-label="Columns"
                className="grid grid-cols-2 gap-1 rounded-xl border border-[#E2E8F0] bg-[#F4F6FA] p-1"
              >
                {([1, 2] as const).map((col) => {
                  const active = heroConfig.columns === col;
                  return (
                    <button
                      key={col}
                      type="button"
                      disabled={disabled}
                      aria-pressed={active}
                      onClick={() => handleColumnsChange(col)}
                      className={cn(
                        'flex h-[42px] items-center justify-center rounded-lg px-3 text-xs font-semibold transition-colors',
                        active
                          ? 'bg-[#040A38] text-white shadow-xs'
                          : 'text-[#4B5563] hover:bg-white hover:text-[#040A38]',
                      )}
                    >
                      {col === 1 ? '1 Col' : '2 Cols'}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Row 2: Column Slot Assignment Inset */}
          <div className="flex flex-col gap-3.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            {heroConfig.columns === 2 ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="heroLeftSlot" className="text-xs font-semibold text-[#040A38]">
                    Left Column
                  </Label>
                  <select
                    id="heroLeftSlot"
                    value={heroConfig.leftSlot}
                    disabled={disabled}
                    onChange={(e) => onConfigChange({ leftSlot: e.target.value as HeroSlot })}
                    className="flex h-9 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#040A38] focus:border-[#040A38] focus:outline-none focus:ring-2 focus:ring-[#040A38]/15"
                  >
                    {SLOT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="heroRightSlot" className="text-xs font-semibold text-[#040A38]">
                      Right Column
                    </Label>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={handleSwapColumns}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#040A38] hover:underline"
                    >
                      <ArrowLeftRight className="h-3 w-3" />
                      Swap
                    </button>
                  </div>
                  <select
                    id="heroRightSlot"
                    value={heroConfig.rightSlot}
                    disabled={disabled}
                    onChange={(e) => onConfigChange({ rightSlot: e.target.value as HeroSlot })}
                    className="flex h-9 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#040A38] focus:border-[#040A38] focus:outline-none focus:ring-2 focus:ring-[#040A38]/15"
                  >
                    {SLOT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label htmlFor="heroSingleSlot" className="text-xs font-semibold text-[#040A38]">
                  Single-Column Content
                </Label>
                <select
                  id="heroSingleSlot"
                  value={
                    heroConfig.leftSlot === 'IMAGE'
                      ? 'IMAGE_ONLY'
                      : heroConfig.rightSlot === 'IMAGE'
                        ? 'TEXT_AND_IMAGE'
                        : 'TEXT_ONLY'
                  }
                  disabled={disabled}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === 'IMAGE_ONLY') {
                      onConfigChange({ leftSlot: 'IMAGE', rightSlot: 'NONE' });
                    } else if (val === 'TEXT_AND_IMAGE') {
                      onConfigChange({ leftSlot: 'TEXT', rightSlot: 'IMAGE' });
                    } else {
                      onConfigChange({ leftSlot: 'TEXT', rightSlot: 'NONE' });
                    }
                  }}
                  className="flex h-9 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#040A38] focus:border-[#040A38] focus:outline-none focus:ring-2 focus:ring-[#040A38]/15"
                >
                  <option value="TEXT_ONLY">Text &amp; CTAs Only</option>
                  <option value="TEXT_AND_IMAGE">Text &amp; CTAs Above Featured Image</option>
                  <option value="IMAGE_ONLY">Featured Image Only</option>
                </select>
              </div>
            )}

            {heroConfig.height === 'FULLSCREEN' ? (
              <label className="inline-flex cursor-pointer items-center gap-2 border-t border-[#E2E8F0] pt-3 text-xs font-medium text-[#4B5563]">
                <input
                  type="checkbox"
                  checked={heroConfig.showScrollCue}
                  disabled={disabled}
                  onChange={(e) => onConfigChange({ showScrollCue: e.target.checked })}
                  className="h-4 w-4 rounded border-[#CBD5E1] accent-[#040A38]"
                />
                Show bottom scroll cue on full-screen hero
              </label>
            ) : null}
          </div>

          {/* Row 3: Typography (3 Separated, Clearly Labeled Tracks) */}
          <div className="grid gap-4 border-t border-[#F1F5F9] pt-4 sm:grid-cols-3">
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[#040A38]">Text Alignment</span>
              <div
                role="group"
                aria-label="Text Alignment"
                className="grid grid-cols-2 gap-1 rounded-xl border border-[#E2E8F0] bg-[#F4F6FA] p-1"
              >
                {(['LEFT', 'CENTER'] as HeroTextAlign[]).map((align) => {
                  const active = heroConfig.textAlign === align;
                  return (
                    <button
                      key={align}
                      type="button"
                      disabled={disabled}
                      aria-pressed={active}
                      onClick={() => onConfigChange({ textAlign: align })}
                      className={cn(
                        'rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors',
                        active
                          ? 'bg-[#040A38] text-white shadow-xs'
                          : 'text-[#4B5563] hover:bg-white hover:text-[#040A38]',
                      )}
                    >
                      {align === 'LEFT' ? 'Left' : 'Center'}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[#040A38]">Heading Scale</span>
              <div
                role="group"
                aria-label="Heading Scale"
                className="grid grid-cols-2 gap-1 rounded-xl border border-[#E2E8F0] bg-[#F4F6FA] p-1"
              >
                {(['STANDARD', 'DISPLAY'] as HeroHeadlineScale[]).map((scale) => {
                  const active = heroConfig.headlineScale === scale;
                  return (
                    <button
                      key={scale}
                      type="button"
                      disabled={disabled}
                      aria-pressed={active}
                      onClick={() => onConfigChange({ headlineScale: scale })}
                      className={cn(
                        'rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors',
                        active
                          ? 'bg-[#040A38] text-white shadow-xs'
                          : 'text-[#4B5563] hover:bg-white hover:text-[#040A38]',
                      )}
                    >
                      {scale === 'DISPLAY' ? 'Display XL' : 'Standard'}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[#040A38]">Text Tone</span>
              <div
                role="group"
                aria-label="Text Tone"
                className="grid grid-cols-3 gap-1 rounded-xl border border-[#E2E8F0] bg-[#F4F6FA] p-1"
              >
                {(['AUTO', 'LIGHT', 'DARK'] as HeroTextTone[]).map((tone) => {
                  const active = heroConfig.textTone === tone;
                  return (
                    <button
                      key={tone}
                      type="button"
                      disabled={disabled}
                      aria-pressed={active}
                      onClick={() => onConfigChange({ textTone: tone })}
                      className={cn(
                        'rounded-lg px-1.5 py-1.5 text-[11px] font-semibold transition-colors',
                        active
                          ? 'bg-[#040A38] text-white shadow-xs'
                          : 'text-[#4B5563] hover:bg-white hover:text-[#040A38]',
                      )}
                    >
                      {tone === 'AUTO' ? 'Auto' : tone === 'LIGHT' ? 'Light' : 'Dark'}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Row 4: Image Display Style */}
          <div className="space-y-2 border-t border-[#F1F5F9] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#040A38]">Image Display Style</span>
              {!hasImageSlotActive ? (
                <span className="text-[11px] text-[#64748B]">
                  Applies when a column is set to Featured Image
                </span>
              ) : null}
            </div>
            <div
              role="group"
              aria-label="Image Display Style"
              className="grid grid-cols-2 gap-1 rounded-xl border border-[#E2E8F0] bg-[#F4F6FA] p-1 sm:grid-cols-4"
            >
              {IMAGE_STYLE_OPTIONS.map((opt) => {
                const active = heroConfig.imageStyle === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={disabled}
                    aria-pressed={active}
                    onClick={() => onConfigChange({ imageStyle: opt.value })}
                    className={cn(
                      'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                      active
                        ? 'bg-[#040A38] text-white shadow-xs'
                        : 'text-[#4B5563] hover:bg-white hover:text-[#040A38]',
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 5: Bottom Section Separator */}
          <div className="space-y-2 border-t border-[#F1F5F9] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#040A38]">Bottom Section Separator</span>
              <span className="text-[11px] text-[#64748B]">
                Transition edge into the next section
              </span>
            </div>
            <div
              role="group"
              aria-label="Bottom Section Separator"
              className="grid grid-cols-2 gap-1 rounded-xl border border-[#E2E8F0] bg-[#F4F6FA] p-1 sm:grid-cols-5"
            >
              {DIVIDER_OPTIONS.map((opt) => {
                const active = heroConfig.bottomDivider === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={disabled}
                    aria-pressed={active}
                    onClick={() => onConfigChange({ bottomDivider: opt.value })}
                    className={cn(
                      'rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors',
                      active
                        ? 'bg-[#040A38] text-white shadow-xs'
                        : 'text-[#4B5563] hover:bg-white hover:text-[#040A38]',
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 2. Background & Animated Canvas Effect */}
        <section className="flex flex-col gap-5 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
          <div className="border-b border-[#F1F5F9] pb-4">
            <h2 className="text-base font-bold tracking-tight text-[#040A38]">
              2. Background &amp; Animated Canvas Effect
            </h2>
            <p className="mt-0.5 text-xs text-[#4B5563]">
              Choose a solid brand color or background artwork, plus an optional animated starfield overlay.
            </p>
          </div>

          {/* Part A: Background Source */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-semibold text-[#040A38]">Background Source</span>
              <div
                role="group"
                aria-label="Background Source"
                className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-[#F4F6FA] p-1"
              >
                <button
                  type="button"
                  disabled={disabled}
                  aria-pressed={heroConfig.bgType === 'COLOR'}
                  onClick={() => onConfigChange({ bgType: 'COLOR' })}
                  className={cn(
                    'rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors',
                    heroConfig.bgType === 'COLOR'
                      ? 'bg-[#040A38] text-white shadow-xs'
                      : 'text-[#4B5563] hover:bg-white hover:text-[#040A38]',
                  )}
                >
                  Solid Color
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  aria-pressed={heroConfig.bgType === 'IMAGE'}
                  onClick={() => onConfigChange({ bgType: 'IMAGE' })}
                  className={cn(
                    'rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors',
                    heroConfig.bgType === 'IMAGE'
                      ? 'bg-[#040A38] text-white shadow-xs'
                      : 'text-[#4B5563] hover:bg-white hover:text-[#040A38]',
                  )}
                >
                  Background Image
                </button>
              </div>
            </div>

            {/* Contextual Panel: Solid Color Swatches OR Background Image */}
            {heroConfig.bgType === 'COLOR' ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-xs font-medium text-[#4B5563]">Brand Swatches</span>
                  <div className="flex items-center gap-2">
                    {HERO_COLOR_SWATCHES.map((swatch) => {
                      const selected = heroConfig.bgColor.toUpperCase() === swatch.hex;
                      return (
                        <button
                          key={swatch.hex}
                          type="button"
                          title={`${swatch.label} (${swatch.hex})`}
                          aria-label={`Set hero background color to ${swatch.label}`}
                          disabled={disabled}
                          onClick={() => onConfigChange({ bgColor: swatch.hex })}
                          style={{ backgroundColor: swatch.hex }}
                          className={cn(
                            'h-7 w-7 rounded-full border transition-transform hover:scale-105',
                            selected
                              ? 'border-[#040A38] ring-2 ring-[#040A38] ring-offset-2'
                              : 'border-[#CBD5E1]',
                          )}
                        />
                      );
                    })}
                  </div>
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-3 py-1.5">
                  <input
                    type="color"
                    aria-label="Custom hero background hex color"
                    value={heroConfig.bgColor}
                    disabled={disabled}
                    onChange={(e) => onConfigChange({ bgColor: e.target.value.toUpperCase() })}
                    className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
                  />
                  <span className="font-mono text-xs font-semibold text-[#040A38]">
                    {heroConfig.bgColor}
                  </span>
                </label>
              </div>
            ) : (
              <div className="flex flex-col gap-3.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
                  <div className="space-y-1.5">
                    <Label htmlFor="heroBgImageUrl" className="text-xs font-semibold text-[#040A38]">
                      Background Image URL
                    </Label>
                    <Input
                      id="heroBgImageUrl"
                      value={heroConfig.bgImageUrl ?? ''}
                      disabled={disabled}
                      onChange={(e) =>
                        onConfigChange({ bgImageUrl: e.target.value.trim() || null })
                      }
                      placeholder="/images/hero-space-bg.jpg"
                      className="rounded-xl border-[#CBD5E1] bg-white font-mono text-xs text-[#040A38]"
                    />
                    {fieldErrors['heroConfig.bgImageUrl'] ? (
                      <p className="text-xs font-medium text-[#991B1B]">
                        {fieldErrors['heroConfig.bgImageUrl']}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-end gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-10 rounded-xl border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#040A38] hover:border-[#040A38]"
                      disabled={disabled}
                      onClick={onOpenBgMediaPicker}
                    >
                      <ImageIcon className="h-3.5 w-3.5" />
                      Choose / Upload BG
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-10 rounded-xl px-3 text-xs font-semibold text-[#4B5563] hover:bg-white hover:text-[#040A38]"
                      disabled={disabled}
                      onClick={() => onConfigChange({ bgImageUrl: '/images/hero-space-bg.jpg' })}
                    >
                      Default Cosmos
                    </Button>
                  </div>
                </div>

                <div className="space-y-1.5 border-t border-[#E2E8F0] pt-3">
                  <div className="flex items-center justify-between text-xs">
                    <Label htmlFor="heroBgOverlayOpacity" className="font-semibold text-[#4B5563]">
                      Readability Overlay Tint
                    </Label>
                    <span className="font-mono font-bold text-[#040A38]">
                      {heroConfig.bgOverlayOpacity}%
                    </span>
                  </div>
                  <input
                    id="heroBgOverlayOpacity"
                    type="range"
                    min={0}
                    max={85}
                    value={heroConfig.bgOverlayOpacity}
                    disabled={disabled}
                    onChange={(e) =>
                      onConfigChange({ bgOverlayOpacity: Number(e.target.value) })
                    }
                    className="w-full accent-[#040A38]"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Part B: Animated Canvas Overlay */}
          <div className="space-y-3 border-t border-[#F1F5F9] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#040A38]">Animated Canvas Overlay</span>
              <span className="text-[11px] text-[#64748B]">Respects prefers-reduced-motion</span>
            </div>

            <div
              role="group"
              aria-label="Animated Canvas Overlay"
              className="grid grid-cols-2 gap-1 rounded-xl border border-[#E2E8F0] bg-[#F4F6FA] p-1 sm:grid-cols-5"
            >
              {EFFECT_OPTIONS.map((opt) => {
                const active = heroConfig.bgEffect === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={disabled}
                    aria-pressed={active}
                    onClick={() => onConfigChange({ bgEffect: opt.value })}
                    className={cn(
                      'rounded-lg px-2 py-2 text-xs font-semibold transition-colors',
                      active
                        ? 'bg-[#040A38] text-white shadow-xs'
                        : 'text-[#4B5563] hover:bg-white hover:text-[#040A38]',
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {heroConfig.bgEffect !== 'NONE' ? (
              <div className="grid gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <Label htmlFor="heroEffectDensity" className="font-semibold text-[#4B5563]">
                      Density
                    </Label>
                    <span className="font-mono font-bold text-[#040A38]">
                      {heroConfig.bgEffectDensity}%
                    </span>
                  </div>
                  <input
                    id="heroEffectDensity"
                    type="range"
                    min={10}
                    max={100}
                    value={heroConfig.bgEffectDensity}
                    disabled={disabled}
                    onChange={(e) =>
                      onConfigChange({ bgEffectDensity: Number(e.target.value) })
                    }
                    className="w-full accent-[#040A38]"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <Label htmlFor="heroEffectSpeed" className="font-semibold text-[#4B5563]">
                      Flicker Speed
                    </Label>
                    <span className="font-mono font-bold text-[#040A38]">
                      {heroConfig.bgEffectSpeed}%
                    </span>
                  </div>
                  <input
                    id="heroEffectSpeed"
                    type="range"
                    min={10}
                    max={100}
                    value={heroConfig.bgEffectSpeed}
                    disabled={disabled}
                    onChange={(e) =>
                      onConfigChange({ bgEffectSpeed: Number(e.target.value) })
                    }
                    className="w-full accent-[#040A38]"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <Label htmlFor="heroEffectOpacity" className="font-semibold text-[#4B5563]">
                      Opacity
                    </Label>
                    <span className="font-mono font-bold text-[#040A38]">
                      {heroConfig.bgEffectOpacity}%
                    </span>
                  </div>
                  <input
                    id="heroEffectOpacity"
                    type="range"
                    min={10}
                    max={100}
                    value={heroConfig.bgEffectOpacity}
                    disabled={disabled}
                    onChange={(e) =>
                      onConfigChange({ bgEffectOpacity: Number(e.target.value) })
                    }
                    className="w-full accent-[#040A38]"
                  />
                </div>
              </div>
            ) : null}
          </div>
        </section>

        {/* 3. Hero Copy, CTAs & Optional Featured Image */}
        <section className="flex flex-col gap-5 rounded-2xl border border-[#E2E8F0] bg-white p-6">
          <h2 className="text-base font-bold text-[#040A38]">
            3. Hero Copy, CTAs &amp; Optional Featured Image
          </h2>

          <div className="grid gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="heroEyebrow" className="text-xs font-semibold">
                Eyebrow Badge
              </Label>
              <Input
                id="heroEyebrow"
                value={values.heroEyebrow}
                onChange={(e) => onFieldChange('heroEyebrow', e.target.value)}
                placeholder="YOUTH TECH ACADEMY  •  AGES 8–18"
                disabled={disabled}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="heroHeadline" className="text-xs font-semibold">
                Hero Headline
              </Label>
              <Input
                id="heroHeadline"
                value={values.heroHeadline}
                onChange={(e) => onFieldChange('heroHeadline', e.target.value)}
                disabled={disabled}
              />
              {fieldErrors.heroHeadline ? (
                <p className="text-xs font-medium text-red-700">{fieldErrors.heroHeadline}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label htmlFor="heroSubheadline" className="text-xs font-semibold text-[#040A38]">
                  Hero Subheadline
                </Label>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={handleWrapTwinkle}
                  className="inline-flex items-center gap-1 rounded-full border border-[#CBD5E1] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#040A38] transition-colors hover:border-[#040A38] hover:bg-[#F4F6FA] disabled:opacity-50"
                >
                  <Sparkles className="h-3 w-3" />
                  Twinkle Selected
                </button>
              </div>
              <Textarea
                ref={subheadlineRef}
                id="heroSubheadline"
                value={values.heroSubheadline}
                onChange={(e) => onFieldChange('heroSubheadline', e.target.value)}
                disabled={disabled}
              />
              <p className="text-[11px] text-[#64748B]">
                Wrap any word in{' '}
                <code className="rounded bg-[#F4F6FA] px-1 py-0.5 font-mono text-[10px] text-[#040A38]">
                  &lt;twinkle&gt;word&lt;/twinkle&gt;
                </code>{' '}
                (or highlight text and click Twinkle Selected) to add animated sparkles.
              </p>
              {fieldErrors.heroSubheadline ? (
                <p className="text-xs font-medium text-red-700">{fieldErrors.heroSubheadline}</p>
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="heroPrimaryCtaLabel" className="text-xs font-semibold">
                  Primary CTA Label
                </Label>
                <Input
                  id="heroPrimaryCtaLabel"
                  value={values.heroPrimaryCtaLabel}
                  onChange={(e) => onFieldChange('heroPrimaryCtaLabel', e.target.value)}
                  disabled={disabled}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="heroPrimaryCtaUrl" className="text-xs font-semibold">
                  Primary CTA URL
                </Label>
                <Input
                  id="heroPrimaryCtaUrl"
                  value={values.heroPrimaryCtaUrl}
                  onChange={(e) => onFieldChange('heroPrimaryCtaUrl', e.target.value)}
                  placeholder="#programs"
                  disabled={disabled}
                />
                {fieldErrors.heroPrimaryCtaUrl ? (
                  <p className="text-xs font-medium text-red-700">{fieldErrors.heroPrimaryCtaUrl}</p>
                ) : null}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="heroSecondaryCtaLabel" className="text-xs font-semibold">
                  Secondary CTA Label (Optional)
                </Label>
                <Input
                  id="heroSecondaryCtaLabel"
                  value={values.heroSecondaryCtaLabel}
                  onChange={(e) => onFieldChange('heroSecondaryCtaLabel', e.target.value)}
                  disabled={disabled}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="heroSecondaryCtaUrl" className="text-xs font-semibold">
                  Secondary CTA URL (Optional)
                </Label>
                <Input
                  id="heroSecondaryCtaUrl"
                  value={values.heroSecondaryCtaUrl}
                  onChange={(e) => onFieldChange('heroSecondaryCtaUrl', e.target.value)}
                  placeholder="/news/spring-open-house-2026"
                  disabled={disabled}
                />
                {fieldErrors.heroSecondaryCtaUrl ? (
                  <p className="text-xs font-medium text-red-700">
                    {fieldErrors.heroSecondaryCtaUrl}
                  </p>
                ) : null}
              </div>
            </div>
          </div>

          {/* Optional Featured Column Image */}
          <div className="flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-[#F4F6FA] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-[#040A38]">
                  Optional Featured Column Image
                </span>
                <p className="text-[11px] text-[#4B5563]">
                  Displayed whenever Left or Right Column is set to &ldquo;Featured Image&rdquo;.
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8 bg-white px-3 text-xs"
                  disabled={disabled}
                  onClick={onOpenFeaturedMediaPicker}
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  Choose / Upload Image
                </Button>
                {values.heroImageUrl ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-8 px-2.5 text-xs"
                    disabled={disabled}
                    onClick={() => {
                      onFieldChange('heroImageUrl', '');
                      onFieldChange('heroImageAlt', '');
                    }}
                  >
                    Clear
                  </Button>
                ) : null}
              </div>
            </div>

            {!hasImageSlotActive ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs text-[#4B5563]">
                <span>
                  No column is currently assigned to Featured Image (open background mode active).
                </span>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onConfigChange({ columns: 2, rightSlot: 'IMAGE' })}
                  className="font-semibold text-[#040A38] underline underline-offset-4 hover:text-[#14532D]"
                >
                  Show in Right Column
                </button>
              </div>
            ) : null}

            <div className="grid items-start gap-4 sm:grid-cols-[160px_1fr]">
              <SafeImage
                src={values.heroImageUrl || null}
                alt={values.heroImageAlt || values.schoolName}
                placeholderLabel="No Featured Image"
                className="h-[112px] w-full bg-white"
              />
              <div className="flex flex-col gap-2.5">
                <div className="space-y-1">
                  <Label htmlFor="heroImageUrl" className="text-xs font-semibold">
                    Hero Image URL (https:// or /api/v1/media/...)
                  </Label>
                  <Input
                    id="heroImageUrl"
                    value={values.heroImageUrl}
                    onChange={(e) => onFieldChange('heroImageUrl', e.target.value)}
                    placeholder="https://... or /api/v1/media/..."
                    className="bg-white"
                    disabled={disabled}
                  />
                  {fieldErrors.heroImageUrl ? (
                    <p className="text-xs font-medium text-red-700">{fieldErrors.heroImageUrl}</p>
                  ) : null}
                </div>
                <div className="space-y-1">
                  <Label htmlFor="heroImageAlt" className="text-xs font-semibold">
                    Image Alt Text
                  </Label>
                  <Input
                    id="heroImageAlt"
                    value={values.heroImageAlt}
                    onChange={(e) => onFieldChange('heroImageAlt', e.target.value)}
                    placeholder="Describe the hero image for screen readers"
                    className="bg-white"
                    disabled={disabled}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* RIGHT: Sticky Live Hero Preview Panel */}
      <aside className="flex flex-col gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs xl:sticky xl:top-24">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#040A38]">Live Hero Preview</h3>
            <p className="font-mono text-[11px] text-[#4B5563]">
              {heroConfig.height} • {heroConfig.columns}-Col • {heroConfig.bgEffect}
            </p>
          </div>

          <div
            role="group"
            aria-label="Inline preview device"
            className="inline-flex rounded-lg border border-[#E2E8F0] bg-white p-0.5"
          >
            {(
              [
                { id: 'desktop', label: 'Desktop', icon: Monitor },
                { id: 'tablet', label: 'Tablet', icon: Tablet },
                { id: 'mobile', label: 'Mobile', icon: Smartphone },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = miniViewport === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setMiniViewport(id)}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors',
                    active
                      ? 'bg-[#040A38] text-white'
                      : 'text-[#4B5563] hover:bg-[#F4F6FA] hover:text-[#040A38]',
                  )}
                >
                  <Icon className="h-3 w-3" />
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex justify-center overflow-hidden rounded-xl border border-[#CBD5E1] bg-slate-200/70 p-2">
          <div
            className={cn(
              'overflow-hidden rounded-lg border border-black/10 shadow-sm transition-all',
              miniViewport === 'mobile'
                ? 'w-[240px]'
                : miniViewport === 'tablet'
                  ? 'w-[340px]'
                  : 'w-full',
            )}
          >
            <HeroSection
              schoolName={values.schoolName}
              eyebrow={values.heroEyebrow}
              headline={values.heroHeadline}
              subheadline={values.heroSubheadline}
              primaryCtaLabel={values.heroPrimaryCtaLabel}
              primaryCtaUrl={values.heroPrimaryCtaUrl}
              secondaryCtaLabel={values.heroSecondaryCtaLabel}
              secondaryCtaUrl={values.heroSecondaryCtaUrl}
              imageUrl={values.heroImageUrl || null}
              imageAlt={values.heroImageAlt || values.schoolName}
              heroConfig={heroConfig}
              previewViewport={miniViewport}
              miniPreview
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-[#040A38]">
              Full-Screen Responsive Device Preview
            </p>
            <p className="mt-0.5 text-[11px] leading-4 text-[#4B5563]">
              Inspect exact 1200px Desktop, 768px Tablet, and 390px Mobile viewports with live canvas animation.
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            className="rounded-full bg-[#040A38] text-xs font-semibold text-white hover:bg-[#0B1554]"
            onClick={onOpenHeroPreview}
          >
            <Eye className="h-3.5 w-3.5" />
            Open Full Preview
          </Button>
        </div>
      </aside>
    </div>
  );
}
