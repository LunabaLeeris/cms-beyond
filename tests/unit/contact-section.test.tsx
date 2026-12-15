import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ContactSection } from '@/modules/public/components/contact-section';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ContactSection composable form & validation', () => {
  it('validates required adult consent and fields client-side before sending', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    render(
      <ContactSection
        heading="Let's Chat!"
        subtitle="Send our campus mentors a message."
        contactEmail="admissions@beyondai.edu"
      />,
    );

    await user.click(screen.getByRole('button', { name: /send/i }));

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(screen.getByText(/please enter your email address/i)).toBeInTheDocument();
    expect(
      screen.getByText(/confirm you are an adult \(18\+\) and accept the privacy notice/i),
    ).toBeInTheDocument();
  });

  it('submits a valid inquiry to /api/v1/public/contact and renders confirmation state', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          ok: true,
          data: { id: 'inq-1', topic: 'Admissions & Cohorts', createdAt: '2026-02-15T10:00:00.000Z' },
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    render(<ContactSection contactEmail="admissions@beyondai.edu" />);

    await user.type(screen.getByPlaceholderText('Your e-mail'), 'parent@example.com');
    await user.type(screen.getByPlaceholderText('Parent or guardian full name'), 'Elena Santos');
    await user.type(
      screen.getByPlaceholderText('Your message'),
      'Interested in the Spring robotics cohort for our 12-year-old.',
    );
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: /send/i }));

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/message received/i);
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/v1/public/contact',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('collapses cleanly to single column in mobile CMS preview mode', () => {
    const { container } = render(
      <ContactSection contactEmail="admissions@beyondai.edu" previewViewport="mobile" />,
    );

    const grid = container.querySelector('.grid');
    expect(grid?.className).toContain('grid-cols-1');
    expect(screen.getByPlaceholderText('Your e-mail')).toBeDisabled();
  });
});
