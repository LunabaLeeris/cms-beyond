// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import {
  parseProgramMetadata,
  programMetadataSchema,
  type ProgramMetadata,
} from '@/modules/programs/metadata';
import { ProgramCard } from '@/modules/public/components/program-card';
import { ProgramDetailContentBody } from '@/modules/public/components/program-detail-view';

const SAMPLE_META: ProgramMetadata = {
  enrollmentText: '54 Enrolled • Filling Fast',
  rating: 5.0,
  reviewCount: 51,
  mentorRatio: '10:1 Mentor Ratio',
  kitNote: 'Rover Kit Included',
  cohortTitle: 'Spring 2026 Robotics Studio Cohort',
  outcomes: ['Ultrasonic Sensors', 'Python Control', 'Arena Trials'],
  testimonials: [
    {
      quote: 'Best Saturday program we have ever joined.',
      author: 'David K. • Parent, Cohort 04',
      rating: 5,
    },
  ],
  useDarkCard: false,
};

afterEach(() => {
  cleanup();
});

describe('Programs showcase cards & Brilliant Studio Bento detail view', () => {
  it('validates Program metadata strictly and falls back gracefully on malformed input', () => {
    expect(programMetadataSchema.safeParse(SAMPLE_META).success).toBe(true);
    expect(
      programMetadataSchema.safeParse({
        ...SAMPLE_META,
        rating: 6,
      }).success,
    ).toBe(false);
    expect(
      programMetadataSchema.safeParse({
        ...SAMPLE_META,
        unexpectedField: 'blocked',
      }).success,
    ).toBe(false);

    expect(parseProgramMetadata(null)).toEqual({
      enrollmentText: null,
      rating: null,
      reviewCount: null,
      mentorRatio: null,
      kitNote: null,
      cohortTitle: null,
      outcomes: [],
      testimonials: [],
      useDarkCard: false,
    });
  });

  it('renders enrollment signals, rating, and build chips on ProgramCard while keeping family quotes off the card', () => {
    render(
      <ProgramCard
        program={{
          slug: 'autonomous-robotics',
          title: 'Autonomous Robotics & Sensor Engineering',
          ageGroup: 'Ages 11-14',
          summary: 'Build sensor-guided rovers with Python.',
          duration: '12 Weeks • Saturdays',
          format: 'Robotics Lab',
          imageUrl: '/images/program-robotics.jpg',
          imageAlt: 'Rover illustration',
          metadata: SAMPLE_META,
        }}
      />,
    );

    expect(screen.getByText('54 Enrolled • Filling Fast')).toBeInTheDocument();
    expect(screen.getByText('★ 5.0 (51)')).toBeInTheDocument();
    expect(screen.getByText('Ultrasonic Sensors')).toBeInTheDocument();
    expect(screen.getByText('Python Control')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /explore track/i })).toHaveAttribute(
      'href',
      '/programs/autonomous-robotics',
    );
    // Parent quotes belong strictly inside the detail page, never on the landing thumbnail card
    expect(screen.queryByText(/Best Saturday program/i)).not.toBeInTheDocument();
  });

  it('renders the Variant B Brilliant Studio Bento detail view with Space Navy cohort panel and Family Voices inside', () => {
    render(
      <ProgramDetailContentBody
        program={{
          slug: 'autonomous-robotics',
          title: 'Autonomous Robotics & Sensor Engineering',
          ageGroup: 'Ages 11-14',
          summary: 'Build sensor-guided rovers with Python.',
          bodyMarkdown: '## Curriculum\nStudents wire ultrasonic sensors.',
          duration: '12 Weeks • Saturdays',
          format: 'Robotics Lab',
          imageUrl: '/images/program-robotics.jpg',
          imageAlt: 'Rover illustration',
          metadata: SAMPLE_META,
        }}
        contactEmail="admissions@beyondai.edu"
        admissionsCtaUrl="/#admissions"
        relatedPrograms={[
          {
            id: 'prog-rel-1',
            slug: 'junior-inventors',
            title: 'Junior Inventors',
            ageGroup: 'Ages 8-11',
            summary: 'Hands-on tactile circuits and visual logic.',
            bodyMarkdown: '## Overview',
            duration: '10 Weeks • Saturdays',
            format: 'On-Campus Studio',
            imageUrl: '/images/program-circuits.jpg',
            imageAlt: 'Circuits artwork',
            metadata: SAMPLE_META,
            isFeatured: true,
            sortOrder: 0,
            publishedAt: '2026-01-15T10:00:00.000Z',
            updatedAt: '2026-01-15T10:00:00.000Z',
          },
        ]}
      />,
    );

    expect(screen.getByText('Spring 2026 Robotics Studio Cohort')).toBeInTheDocument();
    expect(screen.getByText('Family Voices')).toBeInTheDocument();
    expect(screen.getByText(/Best Saturday program we have ever joined/i)).toBeInTheDocument();
    expect(screen.getByText('David K. • Parent, Cohort 04')).toBeInTheDocument();
    expect(screen.getByText('Students wire ultrasonic sensors.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /junior inventors/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /see more/i })).toHaveAttribute('href', '/#programs');
  });
});
