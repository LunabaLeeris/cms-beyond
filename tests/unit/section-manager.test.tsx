import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SectionManager } from '@/modules/sections/components/section-manager';
import type { AdminLandingSectionDTO } from '@/modules/sections/dal';

const refreshMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    refresh: refreshMock,
  }),
}));

const initialFixture: AdminLandingSectionDTO[] = [
  {
    id: 'sec-1',
    key: 'HERO',
    label: 'Hero Banner',
    heading: null,
    subtitle: null,
    isVisible: true,
    sortOrder: 0,
    updatedAt: '2026-02-01T00:00:00.000Z',
  },
  {
    id: 'sec-2',
    key: 'STATS',
    label: 'Campus Metrics Strip',
    heading: 'Built for Young Builders',
    subtitle: 'Small studio cohorts',
    isVisible: true,
    sortOrder: 1,
    updatedAt: '2026-02-01T00:00:00.000Z',
  },
  {
    id: 'sec-3',
    key: 'PROGRAMS',
    label: 'Featured Programs',
    heading: 'Learning Tracks',
    subtitle: 'Ages 8-18',
    isVisible: true,
    sortOrder: 2,
    updatedAt: '2026-02-01T00:00:00.000Z',
  },
];

describe('SectionManager interactive controls', () => {
  beforeEach(() => {
    refreshMock.mockReset();
    vi.restoreAllMocks();
  });

  it('reorders sections, toggles visibility, edits inline copy, and saves via PATCH', async () => {
    const user = userEvent.setup();

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          sections: [
            { ...initialFixture[0]!, sortOrder: 0 },
            { ...initialFixture[2]!, heading: 'Updated Tracks', sortOrder: 1 },
            { ...initialFixture[1]!, isVisible: false, sortOrder: 2 },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    render(<SectionManager initialSections={initialFixture} />);

    expect(screen.getByText('3 of 3 Visible')).toBeInTheDocument();

    // Hide Campus Metrics Strip
    await user.click(screen.getByRole('switch', { name: /toggle campus metrics strip visibility/i }));
    expect(screen.getByText('2 of 3 Visible')).toBeInTheDocument();

    // Move Featured Programs up above Campus Metrics Strip
    await user.click(screen.getByRole('button', { name: /move featured programs up/i }));

    // Edit Featured Programs heading inline
    const editButtons = screen.getAllByRole('button', { name: /edit copy/i });
    await user.click(editButtons[1]!);
    const headingInput = screen.getByLabelText(/section heading/i);
    await user.clear(headingInput);
    await user.type(headingInput, 'Updated Tracks');

    // Save Layout
    await user.click(screen.getByRole('button', { name: /save layout/i }));

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/saved and published/i);
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/v1/admin/sections',
      expect.objectContaining({ method: 'PATCH' }),
    );
    const body = JSON.parse(String(fetchSpy.mock.calls[0]?.[1]?.body));
    expect(body.sections.map((s: { key: string }) => s.key)).toEqual([
      'HERO',
      'PROGRAMS',
      'STATS',
    ]);
    expect(body.sections[1].heading).toBe('Updated Tracks');
    expect(body.sections[2].isVisible).toBe(false);
    expect(refreshMock).toHaveBeenCalledTimes(1);
  });
});
