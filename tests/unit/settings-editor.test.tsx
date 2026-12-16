import { createEvent, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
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

  it('supports compact FAQ rows, Details modal, Add Question Below modal, drag reordering, and deleted-question flag', async () => {
    const user = userEvent.setup();
    const settingsWithFaqs: AdminSiteSettingsDTO = {
      ...baseSettings,
      faqItems: [
        {
          id: 'faq-1',
          category: 'ADMISSIONS & COHORTS',
          question: 'Does my child need prior coding experience?',
          answer: 'No prior experience is required for our foundational cohorts.',
        },
        {
          id: 'faq-2',
          category: 'SAFETY & STUDIO FORMAT',
          question: 'How are campus labs supervised?',
          answer: 'Every studio cohort maintains a strict 12:1 mentor ratio.',
        },
      ],
    };

    render(<SettingsEditor initialSettings={settingsWithFaqs} initialStats={baseStats} />);

    // Open Tab 4: FAQ
    await user.click(screen.getByRole('tab', { name: /4\. faq/i }));
    expect(screen.getByText('Does my child need prior coding experience?')).toBeInTheDocument();

    // Click Details on FAQ 1 -> opens modal with full answer & allows editing
    const detailsButtons = screen.getAllByRole('button', { name: /^details$/i });
    await user.click(detailsButtons[0]!);

    const detailsModal = screen.getByRole('dialog', { name: /faq question details/i });
    expect(within(detailsModal).getByLabelText(/^answer$/i)).toHaveValue(
      'No prior experience is required for our foundational cohorts.',
    );
    await user.click(within(detailsModal).getByRole('button', { name: /^cancel$/i }));

    // Click "Add question below FAQ 1" -> opens modal and inserts directly after FAQ 1
    await user.click(screen.getByRole('button', { name: /add question below faq 1/i }));
    const addModal = screen.getByRole('dialog', { name: /add faq question/i });
    await user.type(
      within(addModal).getByLabelText(/^question$/i),
      'Are hardware kits included in tuition?',
    );
    await user.type(
      within(addModal).getByLabelText(/^answer$/i),
      'Yes, all robotics sensors and circuit boards are included for every student.',
    );
    await user.click(within(addModal).getByRole('button', { name: /^add question$/i }));

    // New question should appear at position #2 (between original #1 and #2)
    expect(screen.getByText('Are hardware kits included in tuition?')).toBeInTheDocument();
    const dragHandles = screen.getAllByRole('button', { name: /drag to reorder faq/i });
    expect(dragHandles[1]).toHaveAccessibleName(/are hardware kits included in tuition/i);

    // Drag FAQ 1 below FAQ 3 using the 6-dot handle
    const firstHandle = dragHandles[0]!;
    const thirdHandle = dragHandles[2]!;
    const thirdRow = thirdHandle.closest('div')!;
    vi.spyOn(thirdRow, 'getBoundingClientRect').mockReturnValue({
      top: 100,
      bottom: 160,
      height: 60,
      left: 0,
      right: 500,
      width: 500,
      x: 0,
      y: 100,
      toJSON: () => ({}),
    });

    const dataTransfer = {
      effectAllowed: 'move',
      dropEffect: 'move',
      setData: vi.fn(),
      getData: vi.fn(() => 'faq-1'),
      setDragImage: vi.fn(),
    };
    fireEvent.dragStart(firstHandle, { dataTransfer });
    const dragOverEvent = createEvent.dragOver(thirdRow, { dataTransfer });
    Object.defineProperty(dragOverEvent, 'clientY', { value: 150 });
    fireEvent(thirdRow, dragOverEvent);
    fireEvent.drop(thirdRow, { dataTransfer });
    fireEvent.dragEnd(firstHandle);

    const reorderedHandles = screen.getAllByRole('button', { name: /drag to reorder faq/i });
    expect(reorderedHandles[2]).toHaveAccessibleName(/does my child need prior coding experience/i);

    // Delete a saved question -> shows "1 deleted question" flag at the top before saving
    await user.click(screen.getByRole('button', { name: /delete faq 3/i }));
    expect(screen.getByRole('status')).toHaveTextContent(/1 deleted question/i);

    // Restore button brings the deleted saved question back and clears the flag
    await user.click(screen.getByRole('button', { name: /restore question/i }));
    expect(screen.queryByText(/1 deleted question/i)).not.toBeInTheDocument();
  });
});
