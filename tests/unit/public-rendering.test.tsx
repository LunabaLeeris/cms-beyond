import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SafeImage } from '@/components/shared/safe-image';
import { SafeMarkdown } from '@/components/shared/safe-markdown';
import { LandingPageView } from '@/modules/public/components/landing-page-view';
import type { PublicLandingDataDTO } from '@/modules/public/dal';

function buildFixtureData(): PublicLandingDataDTO {
  return {
    settings: {
      schoolName: 'Beyond AI University',
      tagline: 'Preparing Kids to Thrive in a Tech World Beyond AI',
      contactEmail: 'admissions@beyondai.edu',
      contactPhone: '(555) 204-8890',
      campusAddress: '420 Innovation Way',
      announcementEnabled: true,
      announcementText: 'Spring Open House Registration Open',
      announcementLinkLabel: 'Learn More',
      announcementLinkUrl: '/news/open-house',
      heroEyebrow: 'Ages 8-18',
      heroHeadline: 'Preparing Kids to Thrive in a Tech World Beyond AI',
      heroSubheadline: 'Hands-on robotics, computing foundations, and ethical tech.',
      heroPrimaryCtaLabel: 'Explore Programs',
      heroPrimaryCtaUrl: '#programs',
      heroSecondaryCtaLabel: 'Upcoming Open House',
      heroSecondaryCtaUrl: '/news/open-house',
      heroImageUrl: null,
      heroImageAlt: 'Campus robotics lab',
      aboutHeading: 'Why Beyond AI University?',
      aboutBody: 'Teaching durable engineering craft and critical thinking.',
      admissionsCtaLabel: 'Explore Learning Tracks',
      admissionsCtaUrl: '#programs',
      footerNote: '© Beyond AI University',
    },
    sections: [
      { key: 'ANNOUNCEMENT', label: 'Announcement', heading: null, subtitle: null, sortOrder: 0 },
      { key: 'HERO', label: 'Hero', heading: null, subtitle: null, sortOrder: 1 },
      // STATS intentionally omitted to verify hidden sections do not render
      // NEWS intentionally placed before PROGRAMS to verify dynamic sortOrder
      {
        key: 'NEWS',
        label: 'News & Events',
        heading: 'Latest Updates',
        subtitle: 'Campus announcements and showcases',
        sortOrder: 2,
      },
      {
        key: 'PROGRAMS',
        label: 'Programs',
        heading: 'Learning Tracks',
        subtitle: 'Age-grouped studios',
        sortOrder: 3,
      },
      {
        key: 'ABOUT_CTA',
        label: 'About',
        heading: 'Why Beyond AI University?',
        subtitle: null,
        sortOrder: 4,
      },
    ],
    stats: [{ id: 'stat-1', value: '98%', label: 'Parent Satisfaction', description: null, sortOrder: 0 }],
    programs: [
      {
        id: 'prog-1',
        slug: 'junior-inventors',
        title: 'Junior Inventors Lab',
        ageGroup: 'Ages 8-11',
        summary: 'Circuits and visual logic for young builders.',
        bodyMarkdown: '## Overview\nHands-on circuits.',
        duration: '10 Weeks',
        format: 'Studio',
        imageUrl: null,
        imageAlt: null,
        isFeatured: true,
        sortOrder: 0,
        publishedAt: '2026-01-15T10:00:00.000Z',
        updatedAt: '2026-01-15T10:00:00.000Z',
      },
      {
        id: 'prog-2',
        slug: 'autonomous-robotics',
        title: 'Autonomous Robotics Studio',
        ageGroup: 'Ages 11-14',
        summary: 'Sensor-guided rovers built with Python.',
        bodyMarkdown: '## Overview\nAutonomous rovers.',
        duration: '12 Weeks',
        format: 'Robotics Lab',
        imageUrl: null,
        imageAlt: null,
        isFeatured: true,
        sortOrder: 1,
        publishedAt: '2026-01-20T10:00:00.000Z',
        updatedAt: '2026-01-20T10:00:00.000Z',
      },
    ],
    news: [
      {
        id: 'news-1',
        slug: 'open-house',
        title: 'Spring Robotics Open House',
        type: 'EVENT',
        excerpt: 'Visit our robotics studio this Saturday.',
        bodyMarkdown: 'Bring the family!',
        imageUrl: null,
        imageAlt: null,
        eventDate: '2026-04-18T17:00:00.000Z',
        eventLocation: 'Main Hall',
        isFeatured: true,
        publishedAt: '2026-02-01T10:00:00.000Z',
        updatedAt: '2026-02-01T10:00:00.000Z',
      },
      {
        id: 'news-2',
        slug: 'fellowships-open',
        title: 'Community Fellowships Open',
        type: 'ANNOUNCEMENT',
        excerpt: 'Need-based lab fellowships available.',
        bodyMarkdown: 'Apply via admissions.',
        imageUrl: null,
        imageAlt: null,
        eventDate: null,
        eventLocation: null,
        isFeatured: false,
        publishedAt: '2026-01-28T10:00:00.000Z',
        updatedAt: '2026-01-28T10:00:00.000Z',
      },
      {
        id: 'news-3',
        slug: 'regional-robotics-win',
        title: 'Regional Robotics First Place',
        type: 'NEWS',
        excerpt: 'Students built an autonomous maze rover.',
        bodyMarkdown: 'Full story inside.',
        imageUrl: null,
        imageAlt: null,
        eventDate: null,
        eventLocation: null,
        isFeatured: true,
        publishedAt: '2026-02-04T10:00:00.000Z',
        updatedAt: '2026-02-04T10:00:00.000Z',
      },
      {
        id: 'news-4',
        slug: 'winter-cybersecurity-summit',
        title: 'Winter Cybersecurity Summit',
        type: 'NEWS',
        excerpt: 'Family cryptography and capture-the-flag showcase.',
        bodyMarkdown: 'Join our cyber studio.',
        imageUrl: null,
        imageAlt: null,
        eventDate: '2026-12-12T18:00:00.000Z',
        eventLocation: 'Cyber Defense Studio',
        isFeatured: true,
        publishedAt: '2026-02-14T10:00:00.000Z',
        updatedAt: '2026-02-14T10:00:00.000Z',
      },
    ],
  };
}

describe('XSS & safe content rendering', () => {
  it('neutralizes raw script tags, img onerror handlers, and javascript:/data: markdown links', () => {
    const maliciousMarkdown = [
      '## Campus Update',
      '<script>alert("xss")</script>',
      '<img src="x" onerror="alert(1)" />',
      '[Dangerous JS Link](javascript:alert(1))',
      '[Dangerous Data Link](data:text/html,<script>alert(2)</script>)',
      '[Safe Link](https://beyondai.edu/handbook)',
    ].join('\n\n');

    const { container } = render(<SafeMarkdown content={maliciousMarkdown} />);

    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('[onerror]')).toBeNull();
    expect(container.innerHTML).toContain('&lt;script&gt;');
    expect(container.innerHTML).not.toContain('javascript:alert');

    const links = Array.from(container.querySelectorAll('a'));
    expect(links).toHaveLength(1);
    expect(links[0]?.getAttribute('href')).toBe('https://beyondai.edu/handbook');
    expect(links[0]?.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('blocks unsafe image URLs in SafeImage and falls back to placeholder frame', () => {
    const { container } = render(
      <SafeImage src="javascript:alert(1)" alt="Malicious" placeholderLabel="Fallback Frame" />,
    );

    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByText('Fallback Frame')).toBeInTheDocument();
  });
});

describe('Public LandingPageView layout, section ordering, and interactive filters', () => {
  it('skips hidden sections and renders visible sections in exact sortOrder', () => {
    const { container } = render(<LandingPageView data={buildFixtureData()} />);

    const renderedKeys = Array.from(container.querySelectorAll('[data-section-key]')).map((el) =>
      el.getAttribute('data-section-key'),
    );

    expect(renderedKeys).toEqual(['ANNOUNCEMENT', 'HERO', 'NEWS', 'PROGRAMS', 'ABOUT_CTA']);
    expect(screen.queryByText('Parent Satisfaction')).not.toBeInTheDocument();
  });

  it('filters programs by age group, filters news by category, and toggles mobile menu', async () => {
    const user = userEvent.setup();
    render(<LandingPageView data={buildFixtureData()} />);

    // Both programs visible initially
    expect(screen.getByText('Junior Inventors Lab')).toBeInTheDocument();
    expect(screen.getByText('Autonomous Robotics Studio')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Ages 11-14' }));
    expect(screen.queryByText('Junior Inventors Lab')).not.toBeInTheDocument();
    expect(screen.getByText('Autonomous Robotics Studio')).toBeInTheDocument();

    // Filter news by Event
    await user.click(screen.getByRole('button', { name: 'Event' }));
    expect(screen.getByText('Spring Robotics Open House')).toBeInTheDocument();
    expect(screen.queryByText('Community Fellowships Open')).not.toBeInTheDocument();

    // Open & close mobile navigation drawer
    await user.click(screen.getByRole('button', { name: /open navigation menu/i }));
    expect(screen.getByRole('dialog', { name: /mobile navigation/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /close navigation menu/i }));
    expect(screen.queryByRole('dialog', { name: /mobile navigation/i })).not.toBeInTheDocument();
  });

  it('navigates the News & Workshops carousel flush to the last panel and resets on filter change', async () => {
    const user = userEvent.setup();
    const { container } = render(<LandingPageView data={buildFixtureData()} />);

    const track = container.querySelector('[data-carousel-track="true"]');
    const nextButton = screen.getAllByRole('button', { name: /next update/i })[0];
    const prevButton = screen.getAllByRole('button', { name: /previous update/i })[0];
    expect(nextButton).toBeDefined();
    expect(prevButton).toBeDefined();

    // 4 slides at 42% desktop width => total 168%, maxOffset 68% => 3 stops (01 / 03)
    expect(screen.getAllByText('01 / 03').length).toBeGreaterThan(0);
    expect(track?.getAttribute('data-offset-pct')).toBe('0');
    expect(prevButton).toBeDisabled();
    expect(nextButton).not.toBeDisabled();

    // Stop 2: shifts 42%
    await user.click(nextButton!);
    expect(screen.getAllByText('02 / 03').length).toBeGreaterThan(0);
    expect(track?.getAttribute('data-offset-pct')).toBe('42');
    expect(prevButton).not.toBeDisabled();
    expect(nextButton).not.toBeDisabled();

    // Final stop 3: clamps at 68% (168% - 100%) so the last panel sits flush with zero blank space
    await user.click(nextButton!);
    expect(screen.getAllByText('03 / 03').length).toBeGreaterThan(0);
    expect(track?.getAttribute('data-offset-pct')).toBe('68');
    expect(nextButton).toBeDisabled();

    // Filtering resets active slide and offset back to 01 / 01 (0%)
    await user.click(screen.getByRole('button', { name: 'Event' }));
    expect(screen.getAllByText('01 / 01').length).toBeGreaterThan(0);
    expect(track?.getAttribute('data-offset-pct')).toBe('0');
  });

  it('reveals Go back up button after scrolling down and smoothly scrolls to top on click', () => {
    const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    Object.defineProperty(window, 'scrollY', { value: 0, writable: true, configurable: true });

    render(<LandingPageView data={buildFixtureData()} />);

    expect(screen.queryByRole('button', { name: /go back up/i })).not.toBeInTheDocument();

    Object.defineProperty(window, 'scrollY', { value: 650, writable: true, configurable: true });
    fireEvent.scroll(window);

    const backToTopBtn = screen.getByRole('button', { name: /go back up/i });
    expect(backToTopBtn).toBeInTheDocument();

    fireEvent.click(backToTopBtn);
    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
    scrollToSpy.mockRestore();
  });
});
