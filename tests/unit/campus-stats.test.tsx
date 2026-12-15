// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CampusStatsSection } from '@/modules/public/components/campus-stats-section';

afterEach(() => {
  cleanup();
});

describe('CampusStatsSection (Starry Editorial Metrics Strip)', () => {
  it('renders stat figures, labels, descriptions, starry artwork, and live starfield canvas', () => {
    const { container } = render(
      <CampusStatsSection
        stats={[
          {
            id: 's1',
            value: '98%',
            label: 'Parent Satisfaction',
            description: 'Based on annual family surveys across all cohorts.',
          },
          {
            id: 's2',
            value: '12:1',
            label: 'Mentor-to-Student Ratio',
            description: 'Small studio cohorts led by engineers.',
          },
        ]}
      />,
    );

    const section = container.querySelector('[data-section-key="STATS"]');
    expect(section).toBeInTheDocument();
    expect(container.querySelector('img[src="/images/metrics-stars-bg.jpg"]')).toBeInTheDocument();
    expect(container.querySelector('canvas[data-hero-effect="STARFIELD"]')).toBeInTheDocument();
    expect(screen.getByText('98%')).toBeInTheDocument();
    expect(screen.getByText('Parent Satisfaction')).toBeInTheDocument();
    expect(screen.getByText('Based on annual family surveys across all cohorts.')).toBeInTheDocument();
    expect(screen.getByText('12:1')).toBeInTheDocument();
  });

  it('returns null when stats list is empty and adapts cleanly to mobile preview viewport', () => {
    const { container, rerender } = render(<CampusStatsSection stats={[]} />);
    expect(container.firstChild).toBeNull();

    rerender(
      <CampusStatsSection
        previewViewport="mobile"
        stats={[{ id: 's1', value: '100%', label: 'Hands-On Projects', description: 'Real hardware builds.' }]}
      />,
    );

    expect(container.querySelector('.grid-cols-1')).toBeInTheDocument();
    expect(screen.getByText('100%')).toBeInTheDocument();
  });
});
