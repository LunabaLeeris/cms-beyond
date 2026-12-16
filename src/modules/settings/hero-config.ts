import { z } from 'zod';
import { optionalSafeUrlSchema } from '@/lib/validation/url';

export const HERO_HEIGHT_VALUES = ['COMPACT', 'STANDARD', 'FULLSCREEN'] as const;
export const HERO_SLOT_VALUES = ['TEXT', 'IMAGE', 'NONE'] as const;
export const HERO_TEXT_ALIGN_VALUES = ['LEFT', 'CENTER'] as const;
export const HERO_HEADLINE_SCALE_VALUES = ['STANDARD', 'DISPLAY'] as const;
export const HERO_TEXT_TONE_VALUES = ['AUTO', 'LIGHT', 'DARK'] as const;
export const HERO_IMAGE_STYLE_VALUES = ['BORDERED', 'BORDERLESS', 'FLOATING', 'CIRCLE'] as const;
export const HERO_BG_TYPE_VALUES = ['COLOR', 'IMAGE'] as const;
export const HERO_BG_EFFECT_VALUES = [
  'NONE',
  'STARFIELD',
  'CONSTELLATION',
  'ORBIT_GRID',
  'SPACE_GLOW',
] as const;
export const HERO_BOTTOM_DIVIDER_VALUES = [
  'NONE',
  'WAVE',
  'LAYERED_WAVE',
  'CURVE',
  'SLANT',
] as const;

export type HeroHeight = (typeof HERO_HEIGHT_VALUES)[number];
export type HeroSlot = (typeof HERO_SLOT_VALUES)[number];
export type HeroTextAlign = (typeof HERO_TEXT_ALIGN_VALUES)[number];
export type HeroHeadlineScale = (typeof HERO_HEADLINE_SCALE_VALUES)[number];
export type HeroTextTone = (typeof HERO_TEXT_TONE_VALUES)[number];
export type HeroImageStyle = (typeof HERO_IMAGE_STYLE_VALUES)[number];
export type HeroBgType = (typeof HERO_BG_TYPE_VALUES)[number];
export type HeroBgEffect = (typeof HERO_BG_EFFECT_VALUES)[number];
export type HeroBottomDivider = (typeof HERO_BOTTOM_DIVIDER_VALUES)[number];

export const HERO_COLOR_SWATCHES = [
  { label: 'Space Navy', hex: '#040A38' },
  { label: 'Deep Space', hex: '#0B1554' },
  { label: 'Midnight Slate', hex: '#0F172A' },
  { label: 'Pure White', hex: '#FFFFFF' },
  { label: 'Cool Mist', hex: '#F4F6FA' },
] as const;

const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9A-Fa-f]{6}$/, 'Enter a valid 6-digit hex color (e.g. #040A38)');

export const heroConfigSchema = z
  .object({
    height: z.enum(HERO_HEIGHT_VALUES).default('FULLSCREEN'),
    columns: z.union([z.literal(1), z.literal(2)]).default(2),
    leftSlot: z.enum(HERO_SLOT_VALUES).default('TEXT'),
    rightSlot: z.enum(HERO_SLOT_VALUES).default('NONE'),
    textAlign: z.enum(HERO_TEXT_ALIGN_VALUES).default('LEFT'),
    headlineScale: z.enum(HERO_HEADLINE_SCALE_VALUES).default('DISPLAY'),
    textTone: z.enum(HERO_TEXT_TONE_VALUES).default('AUTO'),
    imageStyle: z.enum(HERO_IMAGE_STYLE_VALUES).default('BORDERED'),
    bgType: z.enum(HERO_BG_TYPE_VALUES).default('IMAGE'),
    bgColor: hexColorSchema.default('#040A38'),
    bgImageUrl: optionalSafeUrlSchema.default('/images/hero-space-bg.jpg'),
    bgOverlayOpacity: z.number().int().min(0).max(85).default(16),
    bgEffect: z.enum(HERO_BG_EFFECT_VALUES).default('STARFIELD'),
    bgEffectDensity: z.number().int().min(10).max(100).default(72),
    bgEffectSpeed: z.number().int().min(10).max(100).default(55),
    bgEffectOpacity: z.number().int().min(10).max(100).default(85),
    showScrollCue: z.boolean().default(true),
    bottomDivider: z.enum(HERO_BOTTOM_DIVIDER_VALUES).default('WAVE'),
  })
  .strict();

export type HeroConfig = z.infer<typeof heroConfigSchema>;

export const DEFAULT_HERO_CONFIG: HeroConfig = {
  height: 'FULLSCREEN',
  columns: 2,
  leftSlot: 'TEXT',
  rightSlot: 'NONE',
  textAlign: 'LEFT',
  headlineScale: 'DISPLAY',
  textTone: 'AUTO',
  imageStyle: 'BORDERED',
  bgType: 'IMAGE',
  bgColor: '#040A38',
  bgImageUrl: '/images/hero-space-bg.jpg',
  bgOverlayOpacity: 16,
  bgEffect: 'STARFIELD',
  bgEffectDensity: 72,
  bgEffectSpeed: 55,
  bgEffectOpacity: 85,
  showScrollCue: true,
  bottomDivider: 'WAVE',
};

/**
 * Safely normalizes a database JSON column or partial value into a complete HeroConfig.
 */
export function parseHeroConfig(raw: unknown): HeroConfig {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...DEFAULT_HERO_CONFIG };
  }

  const parsed = heroConfigSchema.safeParse({
    ...DEFAULT_HERO_CONFIG,
    ...(raw as Record<string, unknown>),
  });

  if (parsed.success) {
    return parsed.data;
  }

  return { ...DEFAULT_HERO_CONFIG };
}

/**
 * Resolves whether hero foreground typography should use light (white) or dark (navy) ink.
 */
export function resolveHeroTextTone(config: HeroConfig): 'LIGHT' | 'DARK' {
  if (config.textTone === 'LIGHT' || config.textTone === 'DARK') {
    return config.textTone;
  }

  if (config.bgType === 'IMAGE' && config.bgImageUrl) {
    return 'LIGHT';
  }

  const hex = config.bgColor.replace('#', '');
  if (hex.length !== 6) {
    return 'LIGHT';
  }

  const r = parseInt(hex.slice(0, 2), 16) / 255;
  const g = parseInt(hex.slice(2, 4), 16) / 255;
  const b = parseInt(hex.slice(4, 6), 16) / 255;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;

  return luminance > 0.58 ? 'DARK' : 'LIGHT';
}
