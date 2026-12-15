// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProgramsManager } from '@/modules/programs/components/programs-manager';
import type { AdminProgramDTO } from '@/modules/programs/dal';
import {
  LandingSectionsPreviewCanvas,
  SiteHeroStatsPreviewCanvas,
} from '@/modules/admin/components/cms-preview-renderers';
import type { PublicLandingDataDTO } from '@/modules/public/dal';
import type { AdminLandingSectionDTO } from '@/modules/sections/dal';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
}));

const SAMPLE_PROGRAM: AdminProgramDTO = {
  id: 'prog-1',
  slug: 'robotics-studio',
  title: 'Robotics & Sensor Studio',
  ageGroup: 'Ages 11-14',
  summary: 'Build autonomous rovers and sensor circuits.',
  bodyMarkdown: '## Curriculum\nHands-on robotics engineering.',
  duration: '12 Weeks',
  format: 'On-Campus Lab',
  imageUrl: null,
  imageAlt: null,
  status: 'DRAFT',
  isFeatured: true,
  sortOrder: 0,
  publishedAt: null,
  createdAt: '2026-12-15T10:00:00.000Z',
  updatedAt: '2026-12-15T10:00:00.000Z',
};

const SAMPLE_LANDING: PublicLandingDataDTO = {
  settings: {
    schoolName: 'Beyond AI University',
    tagline: 'Tech beyond AI for kids',
    contactEmail: 'admissions@beyondai.edu',
    contactPhone: null,
    campusAddress: null,
    announcementEnabled: true,
    announcementText: 'Spring Cohort Open!',
    announcementLinkLabel: 'Learn More',
    announcementLinkUrl: '#programs',
    heroEyebrow: 'Ages 8-18',
    heroHeadline: 'Preparing Kids Beyond AI',
    heroSubheadline: 'Hands-on tech pathways.',
    heroPrimaryCtaLabel: 'Explore Programs',
    heroPrimaryCtaUrl: '#programs',
    heroSecondaryCtaLabel: null,
    heroSecondaryCtaUrl: null,
    heroImageUrl: null,
    heroImageAlt: null,
    aboutHeading: 'Our Mission',
    aboutBody: 'Durable computing skills.',
    admissionsCtaLabel: 'Apply Info',
    admissionsCtaUrl: '#admissions',
    footerNote: null,
  },
  sections: [],
  stats: [{ id: 'st-1', value: '12:1', label: 'Mentor Ratio', description: null, sortOrder: 0 }],
  programs: [],
  news: [],
};

afterEach(() => {
  cleanup();
});

describe('Responsive Desktop / Tablet / Mobile Live Preview', () => {
  it('opens live draft Program preview across Desktop, Tablet, Mobile, Card, and Detail Page modes', () => {
    render(<ProgramsManager initialPrograms={[SAMPLE_PROGRAM]} />);

    // Open Edit drawer and type an unsaved title change
    fireEvent.click(screen.getByRole('button', { name: /^edit$/i }));
    fireEvent.change(screen.getByLabelText(/^title$/i), {
      target: { value: 'Unsaved Quantum Robotics Draft' },
    });

    // Click Preview Card inside the slide-over editor
    fireEvent.click(screen.getByRole('button', { name: /preview card/i }));

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent('Unsaved Quantum Robotics Draft');
    expect(dialog.querySelector('[data-preview-viewport="desktop"]')).toBeInTheDocument();

    // Switch to Mobile (390px)
    fireEvent.click(screen.getByRole('button', { name: /mobile/i }));
    expect(dialog.querySelector('[data-preview-viewport="mobile"]')).toBeInTheDocument();

    // Switch to Detail Page tab and verify Safe Markdown renders
    fireEvent.click(screen.getByRole('tab', { name: /detail page/i }));
    expect(dialog).toHaveTextContent('Hands-on robotics engineering.');

    // Switch to Tablet (768px)
    fireEvent.click(screen.getByRole('button', { name: /tablet/i }));
    expect(dialog.querySelector('[data-preview-viewport="tablet"]')).toBeInTheDocument();
  });

  it('reflects live unsaved edits in SiteHeroStatsPreviewCanvas and hides toggled-off sections in LandingSectionsPreviewCanvas', () => {
    const { rerender } = render(
      <SiteHeroStatsPreviewCanvas
        viewport="mobile"
        settings={{
          schoolName: 'Beyond AI University',
          tagline: 'Tech beyond AI',
          contactEmail: 'admissions@beyondai.edu',
          contactPhone: '',
          campusAddress: '',
          announcementEnabled: true,
          announcementText: 'Unsaved Banner Text',
          announcementLinkLabel: 'View',
          heroEyebrow: 'New Eyebrow',
          heroHeadline: 'Unsaved Live Hero Headline',
          heroSubheadline: 'Subheadline text',
          heroPrimaryCtaLabel: 'Start Now',
          heroSecondaryCtaLabel: '',
          heroImageUrl: '',
          heroImageAlt: '',
          aboutHeading: 'Our Mission',
          aboutBody: 'Teaching kids durable tech skills.',
          admissionsCtaLabel: 'Request Info',
          footerNote: '',
        }}
        stats={[
          { value: '99%', label: 'Visible Stat', isVisible: true },
          { value: '0%', label: 'Hidden Stat', isVisible: false },
        ]}
      />,
    );

    expect(screen.getByText('Unsaved Banner Text')).toBeInTheDocument();
    expect(screen.getByText('Unsaved Live Hero Headline')).toBeInTheDocument();
    expect(screen.getByText('Visible Stat')).toBeInTheDocument();
    expect(screen.queryByText('Hidden Stat')).not.toBeInTheDocument();

    const draftSections: AdminLandingSectionDTO[] = [
      {
        id: 'sec-1',
        key: 'HERO',
        label: 'Hero Banner',
        heading: 'Custom Draft Hero Heading',
        subtitle: null,
        isVisible: true,
        sortOrder: 0,
        updatedAt: '2026-12-15T10:00:00.000Z',
      },
      {
        id: 'sec-2',
        key: 'STATS',
        label: 'Campus Metrics Strip',
        heading: null,
        subtitle: null,
        isVisible: false,
        sortOrder: 1,
        updatedAt: '2026-12-15T10:00:00.000Z',
      },
    ];

    rerender(
      <LandingSectionsPreviewCanvas
        draftSections={draftSections}
        landingData={SAMPLE_LANDING}
        viewport="desktop"
      />,
    );

    expect(screen.getByText('Custom Draft Hero Heading')).toBeInTheDocument();
    expect(screen.queryByText('Mentor Ratio')).not.toBeInTheDocument();
  });
});
