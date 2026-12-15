import { describe, expect, it } from 'vitest';
import { isSafeUrl, optionalSafeUrlSchema, safeUrlSchema, slugify, slugSchema } from '@/lib/validation/url';
import { analyticsEventInputSchema } from '@/modules/analytics/schema';
import { mediaExternalUrlSchema } from '@/modules/media/schema';
import { newsCreateSchema } from '@/modules/news/schema';
import { programCreateSchema } from '@/modules/programs/schema';
import { landingSectionsUpdateSchema } from '@/modules/sections/schema';
import { campusStatCreateSchema, siteSettingsUpdateSchema } from '@/modules/settings/schema';
import { staffCreateSchema } from '@/modules/users/schema';

describe('URL protocol allowlist & slug validation', () => {
  it('accepts safe https, http, single-slash relative paths, and in-page anchors', () => {
    const validUrls = [
      'https://beyondai.edu/open-house',
      'http://localhost:3000/programs/robotics',
      '/programs/autonomous-robotics',
      '/api/v1/media/asset-123',
      '#programs',
    ];

    for (const url of validUrls) {
      expect(isSafeUrl(url)).toBe(true);
      expect(safeUrlSchema.safeParse(url).success).toBe(true);
    }
  });

  it('rejects javascript:, data:, vbscript:, file:, protocol-relative //, and control characters', () => {
    const dangerousUrls = [
      'javascript:alert(1)',
      'JAVASCRIPT:alert(document.cookie)',
      'data:text/html,<script>alert(1)</script>',
      'vbscript:msgbox(1)',
      'file:///etc/passwd',
      '//evil.example.com/phish',
      '/\\evil.example.com',
      'https://example.com/\u0000evil',
      '   ',
    ];

    for (const url of dangerousUrls) {
      expect(isSafeUrl(url)).toBe(false);
      expect(safeUrlSchema.safeParse(url).success).toBe(false);
    }
  });

  it('normalizes optional empty URL strings to null and validates slugs', () => {
    expect(optionalSafeUrlSchema.parse('')).toBeNull();
    expect(optionalSafeUrlSchema.parse(undefined)).toBeNull();
    expect(optionalSafeUrlSchema.parse('https://beyondai.edu/banner.png')).toBe(
      'https://beyondai.edu/banner.png',
    );

    expect(slugify('  Junior Inventors: Logic & Circuits! ')).toBe('junior-inventors-logic-circuits');
    expect(slugSchema.safeParse('valid-slug-2026').success).toBe(true);
    expect(slugSchema.safeParse('Bad Slug!').success).toBe(false);
    expect(slugSchema.safeParse('../traversal').success).toBe(false);
  });
});

describe('Domain Zod .strict() schemas & mass-assignment protection', () => {
  it('validates Program payloads and rejects unexpected privileged fields', () => {
    const valid = programCreateSchema.safeParse({
      title: 'Robotics Lab',
      ageGroup: 'Ages 11-14',
      summary: 'Hands-on sensor-guided robotics built with Python.',
      bodyMarkdown: '## Overview\nStudents wire and code autonomous rovers.',
      imageUrl: '/api/v1/media/abc',
      status: 'PUBLISHED',
    });
    expect(valid.success).toBe(true);

    // Mass-assignment attempt with unrecognized field
    const massAssign = programCreateSchema.safeParse({
      title: 'Robotics Lab',
      ageGroup: 'Ages 11-14',
      summary: 'Hands-on sensor-guided robotics built with Python.',
      bodyMarkdown: '## Overview\nStudents wire and code autonomous rovers.',
      id: 'forced-id',
      role: 'ADMIN',
    });
    expect(massAssign.success).toBe(false);
  });

  it('validates SiteSettings & rejects javascript: CTA URLs and unknown keys', () => {
    const baseSettings = {
      schoolName: 'Beyond AI University',
      tagline: 'Tech beyond AI for young learners',
      contactEmail: 'admissions@beyondai.edu',
      announcementEnabled: true,
      heroHeadline: 'Preparing Kids to Thrive in a Tech World Beyond AI',
      heroSubheadline: 'Hands-on engineering, robotics, and ethical computing for ages 8-18.',
      heroPrimaryCtaLabel: 'Explore Programs',
      heroPrimaryCtaUrl: '#programs',
      aboutHeading: 'Our Mission',
      aboutBody: 'Teaching durable computing skills and critical thinking.',
      admissionsCtaLabel: 'Apply Info',
      admissionsCtaUrl: 'https://beyondai.edu/admissions',
    };

    expect(siteSettingsUpdateSchema.safeParse(baseSettings).success).toBe(true);

    const badCta = siteSettingsUpdateSchema.safeParse({
      ...baseSettings,
      heroPrimaryCtaUrl: 'javascript:alert(1)',
    });
    expect(badCta.success).toBe(false);

    const extraField = siteSettingsUpdateSchema.safeParse({
      ...baseSettings,
      isAdmin: true,
    });
    expect(extraField.success).toBe(false);
  });

  it('rejects duplicate LandingSection keys and validates News, Stats, Media, and Staff schemas', () => {
    const dupSections = landingSectionsUpdateSchema.safeParse({
      sections: [
        { key: 'HERO', isVisible: true, sortOrder: 0 },
        { key: 'HERO', isVisible: false, sortOrder: 1 },
      ],
    });
    expect(dupSections.success).toBe(false);

    expect(
      newsCreateSchema.safeParse({
        title: 'Spring Open House',
        type: 'EVENT',
        excerpt: 'Tour our robotics studios and meet mentors.',
        bodyMarkdown: 'Join us Saturday morning for live student demos.',
        eventDate: '2026-04-18',
      }).success,
    ).toBe(true);

    expect(campusStatCreateSchema.safeParse({ value: '12:1', label: 'Mentor Ratio' }).success).toBe(
      true,
    );

    expect(
      mediaExternalUrlSchema.safeParse({
        externalUrl: '/relative-only.png',
        originalName: 'campus.png',
        altText: 'Campus view',
      }).success,
    ).toBe(false);

    expect(
      staffCreateSchema.safeParse({
        name: 'Jordan Lee',
        email: 'jordan@beyondai.edu',
        role: 'EDITOR',
        password: 'short',
      }).success,
    ).toBe(false);
  });

  it('enforces privacy-first analytics bounds and blocks PII / extreme dwell times', () => {
    expect(
      analyticsEventInputSchema.safeParse({
        eventType: 'TIME_ON_PAGE',
        path: '/programs/autonomous-robotics',
        contentType: 'PROGRAM',
        contentSlug: 'autonomous-robotics',
        durationSec: 45,
        deviceType: 'DESKTOP',
      }).success,
    ).toBe(true);

    // Rejects negative or poisoned dwell times > 1800s
    expect(
      analyticsEventInputSchema.safeParse({
        eventType: 'TIME_ON_PAGE',
        path: '/',
        durationSec: 99999,
      }).success,
    ).toBe(false);

    // Rejects extra PII fields via .strict()
    expect(
      analyticsEventInputSchema.safeParse({
        eventType: 'PAGE_VIEW',
        path: '/',
        ipAddress: '192.168.1.5',
      }).success,
    ).toBe(false);
  });
});
