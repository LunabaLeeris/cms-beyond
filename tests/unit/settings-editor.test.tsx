import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SettingsEditor } from '@/modules/settings/components/settings-editor';
import type { AdminCampusStatDTO, AdminSiteSettingsDTO } from '@/modules/settings/dal';

const refreshMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    refresh: refreshMock,
  }),
}));

const baseSettings: AdminSiteSettingsDTO = {
  id: 'default',
  schoolName: 'Beyond AI University',
  tagline: 'Tech beyond AI',
  contactEmail: 'admissions@beyondai.edu',
  contactPhone: '(555) 204-8890',
  campusAddress: '420 Innovation Way',
  announcementEnabled: true,
  announcementText: 'Open House Registration Open',
  announcementLinkLabel: 'Learn More',
  announcementLinkUrl: '/news/open-house',
  heroEyebrow: 'Ages 8-18',
  heroHeadline: 'Preparing Kids to Thrive in a Tech World Beyond AI',
  heroSubheadline: 'Hands-on robotics, computing foundations, and ethical tech.',
  heroPrimaryCtaLabel: 'Explore Programs',
  heroPrimaryCtaUrl: '#programs',
  heroSecondaryCtaLabel: 'Open House',
  heroSecondaryCtaUrl: '/news/open-house',
  heroImageUrl: null,
  heroImageAlt: 'Campus lab',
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
    value: '98%',
    label: 'Parent Satisfaction',
    description: null,
    isVisible: true,
    sortOrder: 0,
    updatedAt: '2026-02-01T00:00:00.000Z',
  },
];

describe('SettingsEditor 3-tab workflow & explicit Save behavior', () => {
  beforeEach(() => {
    refreshMock.mockReset();
    vi.restoreAllMocks();
  });

  it('stages Hero and Campus Stat changes across tabs and only saves on Save & Publish Live', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            settings: { ...baseSettings, heroHeadline: 'New Live Hero Headline' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            stats: [
              baseStats[0],
              {
                id: 'stat-2',
                value: '12:1',
                label: 'Mentor Ratio',
                description: null,
                isVisible: true,
                sortOrder: 1,
                updatedAt: '2026-02-02T00:00:00.000Z',
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

    render(<SettingsEditor initialSettings={baseSettings} initialStats={baseStats} />);

    // Switch to Tab 2: Hero Content & edit headline
    await user.click(screen.getByRole('tab', { name: /2\. hero content/i }));
    const headlineInput = screen.getByLabelText(/hero headline/i);
    await user.clear(headlineInput);
    await user.type(headlineInput, 'New Live Hero Headline');

    // Switch to Tab 3: Campus Stats & add a stat row
    await user.click(screen.getByRole('tab', { name: /3\. campus stats/i }));
    await user.click(screen.getByRole('button', { name: /add stat/i }));
    await user.type(screen.getByLabelText(/stat 2 value/i), '12:1');
    await user.type(screen.getByLabelText(/stat 2 label/i), 'Mentor Ratio');

    // Confirm zero auto-save calls occurred before clicking Save
    expect(fetchSpy).not.toHaveBeenCalled();

    // Explicitly save
    await user.click(screen.getByRole('button', { name: /save & publish live/i }));

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/saved and published live/i);
    });

    expect(fetchSpy).toHaveBeenNthCalledWith(
      1,
      '/api/v1/admin/settings',
      expect.objectContaining({ method: 'PATCH' }),
    );
    expect(fetchSpy).toHaveBeenNthCalledWith(
      2,
      '/api/v1/admin/stats',
      expect.objectContaining({ method: 'PUT' }),
    );
    expect(refreshMock).toHaveBeenCalledTimes(1);
  });
});
