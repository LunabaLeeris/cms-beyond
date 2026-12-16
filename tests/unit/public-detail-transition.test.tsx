// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import Link from 'next/link';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PublicDetailTransitionProvider } from '@/modules/public/components/public-detail-transition-provider';

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
}));

afterEach(() => {
  cleanup();
});

describe('PublicDetailTransitionProvider instant optimistic skeletons', () => {
  it('immediately shows the Program detail skeleton when clicking an Explore Track link', () => {
    render(
      <PublicDetailTransitionProvider>
        <Link href="/programs/autonomous-robotics" onClick={(e) => e.preventDefault()}>
          Explore Track
        </Link>
      </PublicDetailTransitionProvider>,
    );

    const link = screen.getByRole('link', { name: /explore track/i });
    fireEvent.click(link);

    const skeleton = screen.getByLabelText('Loading program details');
    expect(skeleton).toBeInTheDocument();
    expect(skeleton).toHaveAttribute('data-detail-skeleton', 'program');
  });

  it('immediately shows the News detail skeleton when clicking a Read article link', () => {
    render(
      <PublicDetailTransitionProvider>
        <Link href="/news/spring-open-house-2026" onClick={(e) => e.preventDefault()}>
          Read article
        </Link>
      </PublicDetailTransitionProvider>,
    );

    fireEvent.click(screen.getByRole('link', { name: /read article/i }));

    const skeleton = screen.getByLabelText('Loading article details');
    expect(skeleton).toBeInTheDocument();
    expect(skeleton).toHaveAttribute('data-detail-skeleton', 'news');
  });

  it('immediately shows the Staff CMS login skeleton when clicking Staff CMS', () => {
    render(
      <PublicDetailTransitionProvider>
        <Link href="/admin" onClick={(e) => e.preventDefault()}>
          Staff CMS
        </Link>
      </PublicDetailTransitionProvider>,
    );

    fireEvent.click(screen.getByRole('link', { name: /staff cms/i }));

    const skeleton = screen.getByLabelText('Loading Staff CMS sign in');
    expect(skeleton).toBeInTheDocument();
    expect(skeleton).toHaveAttribute('data-detail-skeleton', 'admin');
  });

  it('ignores target="_blank" and Ctrl+Click so new-tab navigation stays untouched', () => {
    render(
      <PublicDetailTransitionProvider>
        <Link href="/programs/ethical-ai" target="_blank" rel="noreferrer">
          Open in New Tab
        </Link>
        <Link href="/news/cybersecurity-summit" onClick={(e) => e.preventDefault()}>
          Ctrl Click Article
        </Link>
      </PublicDetailTransitionProvider>,
    );

    fireEvent.click(screen.getByRole('link', { name: /open in new tab/i }));
    expect(screen.queryByLabelText(/loading/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('link', { name: /ctrl click article/i }), { ctrlKey: true });
    expect(screen.queryByLabelText(/loading/i)).not.toBeInTheDocument();
  });
});
