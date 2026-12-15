import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NewsManager } from '@/modules/news/components/news-manager';
import type { AdminNewsDTO } from '@/modules/news/dal';
import { ProgramsManager } from '@/modules/programs/components/programs-manager';
import type { AdminProgramDTO } from '@/modules/programs/dal';

const refreshMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    refresh: refreshMock,
  }),
}));

const samplePrograms: AdminProgramDTO[] = [
  {
    id: 'p-1',
    slug: 'robotics-lab',
    title: 'Robotics Lab',
    ageGroup: 'Ages 11-14',
    summary: 'Sensor-guided robotics studio.',
    bodyMarkdown: '## Syllabus\nBuild autonomous robots.',
    duration: '12 Weeks',
    format: 'Campus Studio',
    imageUrl: null,
    imageAlt: null,
    status: 'PUBLISHED',
    isFeatured: true,
    sortOrder: 0,
    publishedAt: '2026-01-15T10:00:00.000Z',
    createdAt: '2026-01-10T10:00:00.000Z',
    updatedAt: '2026-01-15T10:00:00.000Z',
  },
];

const sampleNews: AdminNewsDTO[] = [
  {
    id: 'n-1',
    slug: 'open-house',
    title: 'Spring Open House',
    type: 'EVENT',
    excerpt: 'Tour our robotics studios.',
    bodyMarkdown: 'Join us Saturday morning!',
    imageUrl: null,
    imageAlt: null,
    eventDate: '2026-04-18T00:00:00.000Z',
    eventLocation: 'Main Hall',
    status: 'PUBLISHED',
    isFeatured: true,
    publishedAt: '2026-02-01T10:00:00.000Z',
    createdAt: '2026-02-01T10:00:00.000Z',
    updatedAt: '2026-02-01T10:00:00.000Z',
  },
];

describe('ProgramsManager & NewsManager slide-over editors', () => {
  beforeEach(() => {
    refreshMock.mockReset();
    vi.restoreAllMocks();
  });

  it('auto-generates slug, previews Safe Markdown without XSS, and saves a Draft program', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          program: {
            ...samplePrograms[0],
            id: 'p-2',
            title: 'Creative Coding Studio',
            slug: 'creative-coding-studio',
            status: 'DRAFT',
            publishedAt: null,
          },
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const { container } = render(<ProgramsManager initialPrograms={samplePrograms} />);

    await user.click(screen.getByRole('button', { name: /new program/i }));
    fireEvent.change(screen.getByLabelText(/^title$/i), {
      target: { value: 'Creative Coding Studio' },
    });

    expect(screen.getByLabelText(/slug/i)).toHaveValue('creative-coding-studio');

    fireEvent.change(screen.getByLabelText(/card summary/i), {
      target: { value: 'Build interactive stories and clean algorithms.' },
    });
    fireEvent.change(screen.getByLabelText(/body \(safe markdown\)/i), {
      target: { value: '## Projects\n<script>alert(1)</script>' },
    });

    // Switch to Preview tab and confirm script tag is neutralized
    await user.click(screen.getByRole('tab', { name: /preview/i }));
    expect(container.querySelector('script')).toBeNull();
    expect(screen.getByText('Projects')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /save draft/i }));

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/saved "creative coding studio" as draft/i);
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/v1/admin/programs',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('displays Zod 422 field errors clearly inside the editor drawer when validation fails', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Please fix the highlighted program fields',
            details: [
              { field: 'summary', message: 'Summary must be at least 10 characters' },
              { field: 'bodyMarkdown', message: 'Description is required' },
            ],
          },
        }),
        { status: 422, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    render(<ProgramsManager initialPrograms={samplePrograms} />);

    await user.click(screen.getByRole('button', { name: /new program/i }));
    await user.click(screen.getByRole('button', { name: /save draft/i }));

    await waitFor(() => {
      expect(screen.getAllByText(/summary must be at least 10 characters/i).length).toBeGreaterThanOrEqual(1);
    });
    expect(screen.getAllByText(/description is required/i).length).toBeGreaterThanOrEqual(1);
  });

  it('prompts confirmation before deleting a News post and aborts on Cancel', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    render(<NewsManager initialNews={sampleNews} />);

    await user.click(screen.getByRole('button', { name: /^del$/i }));
    expect(screen.getByRole('dialog', { name: /confirm delete post/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /cancel/i }));
    expect(screen.queryByRole('dialog', { name: /confirm delete post/i })).not.toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
