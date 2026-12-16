// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stripTwinkleTags, TwinkleText } from '@/components/shared/twinkle-text';
import { HeroSection } from '@/modules/public/components/hero-section';
import { SettingsEditor } from '@/modules/settings/components/settings-editor';
import type { AdminCampusStatDTO, AdminSiteSettingsDTO } from '@/modules/settings/dal';
import {
  DEFAULT_HERO_CONFIG,
  heroConfigSchema,
  parseHeroConfig,
  resolveHeroTextTone,
} from '@/modules/settings/hero-config';

const refreshMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    refresh: refreshMock,
  }),
}));

const baseSettings: AdminSiteSettingsDTO = {
  id: 'default',
  schoolName: 'Beyond AI University',
  tagline: 'Preparing kids to thrive in a tech world beyond AI.',
  contactEmail: 'admissions@beyondai.edu',
  contactPhone: '(555) 204-8890',
  campusAddress: '420 Innovation Way',
  announcementEnabled: true,
  announcementText: 'Spring 2026 Admissions Open',
  announcementLinkLabel: 'Explore Open House',
  announcementLinkUrl: '/news/open-house',
  heroEyebrow: 'YOUTH TECH ACADEMY • AGES 8–18',
  heroHeadline: 'Preparing kids to thrive in a tech world beyond AI.',
  heroSubheadline: 'Hands-on pathways in critical computing, robotics, and ethical technology.',
  heroPrimaryCtaLabel: 'Explore programs',
  heroPrimaryCtaUrl: '#programs',
  heroSecondaryCtaLabel: 'Upcoming Open House',
  heroSecondaryCtaUrl: '/news/open-house',
  heroImageUrl: null,
  heroImageAlt: null,
  heroConfig: DEFAULT_HERO_CONFIG,
  aboutHeading: 'Why Beyond AI University?',
  aboutBody: 'Teaching foundational computing and engineering craft.',
  admissionsCtaLabel: 'Explore Tracks',
  admissionsCtaUrl: '#programs',
  footerNote: '© Beyond AI University',
  updatedAt: '2026-02-01T00:00:00.000Z',
};

const baseStats: AdminCampusStatDTO[] = [
  {
    id: 'stat-1',
    value: '12:1',
    label: 'Mentor Ratio',
    description: null,
    isVisible: true,
    sortOrder: 0,
    updatedAt: '2026-02-01T00:00:00.000Z',
  },
];

describe('Hero Studio validation, rendering & responsive preview', () => {
  beforeEach(() => {
    refreshMock.mockReset();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('rejects unsafe background image schemes, invalid hex colors, and unknown keys via strict Zod schema', () => {
    expect(
      heroConfigSchema.safeParse({
        ...DEFAULT_HERO_CONFIG,
        bgImageUrl: 'javascript:alert(1)',
      }).success,
    ).toBe(false);

    expect(
      heroConfigSchema.safeParse({
        ...DEFAULT_HERO_CONFIG,
        bgImageUrl: 'data:text/html,<script>alert(1)</script>',
      }).success,
    ).toBe(false);

    expect(
      heroConfigSchema.safeParse({
        ...DEFAULT_HERO_CONFIG,
        bgColor: 'not-a-hex',
      }).success,
    ).toBe(false);

    expect(
      heroConfigSchema.safeParse({
        ...DEFAULT_HERO_CONFIG,
        bgOverlayOpacity: 95,
      }).success,
    ).toBe(false);

    expect(
      heroConfigSchema.safeParse({
        ...DEFAULT_HERO_CONFIG,
        injectedScript: '<script>alert(1)</script>',
      }).success,
    ).toBe(false);

    expect(parseHeroConfig(null)).toEqual(DEFAULT_HERO_CONFIG);
  });

  it('resolves accessible text tone automatically from solid background luminance and image backgrounds', () => {
    expect(resolveHeroTextTone({ ...DEFAULT_HERO_CONFIG, bgType: 'COLOR', bgColor: '#040A38' })).toBe('LIGHT');
    expect(resolveHeroTextTone({ ...DEFAULT_HERO_CONFIG, bgType: 'COLOR', bgColor: '#FFFFFF' })).toBe('DARK');
    expect(resolveHeroTextTone({ ...DEFAULT_HERO_CONFIG, bgType: 'COLOR', bgColor: '#F4F6FA' })).toBe('DARK');
    expect(resolveHeroTextTone({ ...DEFAULT_HERO_CONFIG, bgType: 'IMAGE', bgColor: '#FFFFFF' })).toBe('LIGHT');
    expect(
      resolveHeroTextTone({ ...DEFAULT_HERO_CONFIG, bgType: 'COLOR', bgColor: '#FFFFFF', textTone: 'LIGHT' }),
    ).toBe('LIGHT');
  });

  it('renders open-background Full-Screen Starfield hero by default and shows optional featured image when a column is set to IMAGE', () => {
    const { container, rerender } = render(
      <HeroSection
        schoolName="Beyond AI University"
        eyebrow="YOUTH TECH ACADEMY"
        headline="Preparing kids to thrive in a tech world beyond AI."
        subheadline="Hands-on robotics and computing pathways."
        primaryCtaLabel="Explore programs"
        primaryCtaUrl="#programs"
        secondaryCtaLabel="Upcoming Open House"
        secondaryCtaUrl="#news"
        imageUrl={null}
        imageAlt={null}
        heroConfig={DEFAULT_HERO_CONFIG}
      />,
    );

    const section = container.querySelector('[data-section-key="HERO"]');
    expect(section).toHaveAttribute('data-hero-height', 'FULLSCREEN');
    expect(section).toHaveAttribute('data-hero-effect', 'STARFIELD');
    expect(container.querySelector('canvas[data-hero-effect="STARFIELD"]')).toBeInTheDocument();
    expect(screen.queryByText('Hero Featured Image')).not.toBeInTheDocument();

    rerender(
      <HeroSection
        schoolName="Beyond AI University"
        eyebrow="YOUTH TECH ACADEMY"
        headline="Preparing kids to thrive in a tech world beyond AI."
        subheadline="Hands-on robotics and computing pathways."
        primaryCtaLabel="Explore programs"
        primaryCtaUrl="#programs"
        secondaryCtaLabel={null}
        secondaryCtaUrl={null}
        imageUrl="https://images.example.com/campus.jpg"
        imageAlt="Robotics lab"
        heroConfig={{
          ...DEFAULT_HERO_CONFIG,
          height: 'STANDARD',
          rightSlot: 'IMAGE',
          imageStyle: 'CIRCLE',
          bgType: 'COLOR',
          bgEffect: 'NONE',
        }}
      />,
    );

    expect(container.querySelector('canvas')).toBeNull();
    const img = screen.getByRole('img', { name: 'Robotics lab' });
    expect(img).toHaveAttribute('src', 'https://images.example.com/campus.jpg');

    // Mini preview in mobile mode must collapse a 2-column layout to a single column
    rerender(
      <HeroSection
        schoolName="Beyond AI University"
        eyebrow="YOUTH TECH ACADEMY"
        headline="Preparing kids to thrive in a tech world beyond AI."
        subheadline="Hands-on robotics and computing pathways."
        primaryCtaLabel="Explore programs"
        primaryCtaUrl="#programs"
        secondaryCtaLabel="Upcoming Open House"
        secondaryCtaUrl="#news"
        imageUrl={null}
        imageAlt={null}
        heroConfig={DEFAULT_HERO_CONFIG}
        previewViewport="mobile"
        miniPreview
      />,
    );

    const grid = container.querySelector('.grid');
    expect(grid).toHaveClass('grid-cols-1');
    expect(grid).not.toHaveClass('grid-cols-2');
  });

  it('allows customizing Hero Studio controls, opening Desktop/Tablet/Mobile Hero preview, and saving heroConfig', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          settings: {
            ...baseSettings,
            heroConfig: {
              ...DEFAULT_HERO_CONFIG,
              height: 'COMPACT',
              columns: 1,
              bgEffect: 'CONSTELLATION',
            },
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    render(<SettingsEditor initialSettings={baseSettings} initialStats={baseStats} />);

    await user.click(screen.getByRole('tab', { name: /2\. hero content/i }));

    // Adjust Hero Studio layout, divider & canvas effect
    await user.click(screen.getByRole('button', { name: /compact/i }));
    await user.click(screen.getByRole('button', { name: /1 col/i }));
    await user.click(screen.getByRole('button', { name: /layered wave/i }));
    await user.click(screen.getByRole('button', { name: /constellation/i }));

    // Open responsive Hero Preview modal and test Desktop / Tablet / Mobile switching
    await user.click(
      screen.getByRole('button', { name: /preview hero \(desktop \/ tablet \/ mobile\)/i }),
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog.querySelector('[data-preview-viewport="desktop"]')).toBeInTheDocument();
    expect(dialog.querySelector('[data-hero-height="COMPACT"]')).toBeInTheDocument();
    expect(dialog.querySelector('[data-hero-effect="CONSTELLATION"]')).toBeInTheDocument();
    expect(dialog.querySelector('[data-hero-divider="LAYERED_WAVE"]')).toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: /tablet/i }).at(-1)!);
    expect(dialog.querySelector('[data-preview-viewport="tablet"]')).toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: /mobile/i }).at(-1)!);
    expect(dialog.querySelector('[data-preview-viewport="mobile"]')).toBeInTheDocument();

    // Close preview modal & save
    await user.click(screen.getByRole('button', { name: /close preview/i }));
    await user.click(screen.getByRole('button', { name: /save & publish live/i }));

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/saved and published live/i);
    });

    const [, init] = fetchSpy.mock.calls[0]!;
    const sentBody = JSON.parse(String(init?.body)) as {
      heroConfig: { height: string; columns: number; bgEffect: string; bottomDivider: string };
    };
    expect(sentBody.heroConfig.height).toBe('COMPACT');
    expect(sentBody.heroConfig.columns).toBe(1);
    expect(sentBody.heroConfig.bgEffect).toBe('CONSTELLATION');
    expect(sentBody.heroConfig.bottomDivider).toBe('LAYERED_WAVE');
  });

  it('renders <twinkle>word</twinkle> with animated sparkles while strictly blocking raw HTML/XSS', () => {
    const { container } = render(
      <TwinkleText
        text="Built for <twinkle>curious young creators</twinkle>, not <script>alert(1)</script> or <twinkle><img src=x onerror=alert(1)></twinkle>."
        tone="LIGHT"
      />,
    );

    const twinkleSpans = container.querySelectorAll('[data-twinkle="true"]');
    expect(twinkleSpans).toHaveLength(1);
    expect(twinkleSpans[0]).toHaveTextContent('curious young creators');
    expect(twinkleSpans[0]?.querySelectorAll('svg').length).toBe(3);

    // Zero raw HTML/script/img elements injected
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
    expect(stripTwinkleTags('Built for <twinkle>curious minds</twinkle>!')).toBe(
      'Built for curious minds!',
    );
  });
});
