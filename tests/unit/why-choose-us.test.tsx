import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EditorialSplitRow } from '@/modules/public/components/editorial-split-row';
import { WhyChooseUsSection } from '@/modules/public/components/why-choose-us-section';

describe('WhyChooseUsSection & EditorialSplitRow composable components', () => {
  it('renders the cosmic intro banner and alternating Vision, Mission, and Values split rows', () => {
    render(
      <WhyChooseUsSection
        heading="Why choose us"
        introSubtitle="Inspiring young builders ages 8-18."
        missionBody="Teaching critical computing and autonomous robotics."
        admissionsCtaLabel="Explore Admissions"
        admissionsCtaUrl="/#programs"
      />,
    );

    expect(screen.getByRole('heading', { name: 'Why choose us' })).toBeInTheDocument();
    expect(screen.getByText('Inspiring young builders ages 8-18.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Vision' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Mission' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Values' })).toBeInTheDocument();
    expect(screen.getByText('Teaching critical computing and autonomous robotics.')).toBeInTheDocument();

    const ctaLink = screen.getByRole('link', { name: /explore admissions/i });
    expect(ctaLink).toHaveAttribute('href', '/#programs');
  });

  it('neutralizes unsafe javascript: CTA URLs and collapses cleanly in mobile preview mode', () => {
    const { container } = render(
      <WhyChooseUsSection
        heading="Why choose us"
        missionBody="Hands-on engineering for kids."
        admissionsCtaLabel="Apply Now"
        admissionsCtaUrl="javascript:alert(1)"
        previewViewport="mobile"
      />,
    );

    // In preview mode, CTA renders as a non-navigating span; unsafe URL never appears in DOM
    expect(container.innerHTML).not.toContain('javascript:');
    expect(screen.getByText('Apply Now')).toBeInTheDocument();

    // Mobile preview collapses split rows to 1 column
    const grids = Array.from(container.querySelectorAll('.grid'));
    expect(grids.length).toBe(3);
    for (const grid of grids) {
      expect(grid.className).toContain('grid-cols-1');
    }
  });

  it('blocks unsafe image URLs in EditorialSplitRow', () => {
    const { container } = render(
      <EditorialSplitRow
        title="Safe Row"
        body="Safe copy."
        imageUrl="javascript:alert(1)"
        imageAlt="Malicious"
        imagePosition="right"
        imagePresentation="floating"
      />,
    );

    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Safe Row' })).toBeInTheDocument();
  });
});
