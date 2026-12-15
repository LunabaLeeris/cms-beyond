import { ContentStatus, NewsType, Role, SectionKey } from '@prisma/client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  getPublishedLandingData,
  getPublishedNewsBySlug,
  getPublishedProgramBySlug,
} from '@/modules/public/dal';
import { createTestPrismaClient, resetTestDatabase } from '../helpers/test-db';

const db = createTestPrismaClient();

describe('Public DAL draft isolation & DTO projection (PostgreSQL)', () => {
  beforeAll(async () => {
    await resetTestDatabase(db);

    await db.user.create({
      data: {
        name: 'Internal Admin',
        email: 'secret-admin@beyondai.edu',
        role: Role.ADMIN,
        accounts: {
          create: {
            accountId: 'secret-admin',
            providerId: 'credential',
            password: 'super-secret-scrypt-hash-value',
          },
        },
      },
    });

    await db.siteSettings.create({
      data: {
        id: 'default',
        schoolName: 'Beyond AI University',
        tagline: 'Youth tech beyond AI',
        contactEmail: 'admissions@beyondai.edu',
        heroHeadline: 'Preparing Kids for the Tech World',
        heroSubheadline: 'Critical computing and robotics for ages 8-18.',
        heroPrimaryCtaLabel: 'Explore',
        heroPrimaryCtaUrl: '#programs',
        aboutHeading: 'Our Mission',
        aboutBody: 'Teaching real engineering.',
        admissionsCtaLabel: 'Learn More',
        admissionsCtaUrl: '#programs',
      },
    });

    await db.landingSection.createMany({
      data: [
        { key: SectionKey.HERO, label: 'Hero', isVisible: true, sortOrder: 0 },
        { key: SectionKey.STATS, label: 'Hidden Stats', isVisible: false, sortOrder: 1 },
        { key: SectionKey.PROGRAMS, label: 'Programs', isVisible: true, sortOrder: 2 },
      ],
    });

    await db.campusStat.createMany({
      data: [
        { value: '98%', label: 'Visible Stat', isVisible: true, sortOrder: 0 },
        { value: '0%', label: 'Secret Hidden Stat', isVisible: false, sortOrder: 1 },
      ],
    });

    await db.program.createMany({
      data: [
        {
          slug: 'published-robotics',
          title: 'Published Robotics Track',
          ageGroup: 'Ages 11-14',
          summary: 'Public robotics track.',
          bodyMarkdown: 'Public markdown.',
          status: ContentStatus.PUBLISHED,
          publishedAt: new Date(),
        },
        {
          slug: 'secret-draft-program',
          title: 'Secret Unreleased Program Draft',
          ageGroup: 'Ages 14-18',
          summary: 'Internal draft summary.',
          bodyMarkdown: 'Internal draft body.',
          status: ContentStatus.DRAFT,
        },
      ],
    });

    await db.newsItem.createMany({
      data: [
        {
          slug: 'published-open-house',
          title: 'Published Open House',
          type: NewsType.EVENT,
          excerpt: 'Public event excerpt.',
          bodyMarkdown: 'Public event details.',
          status: ContentStatus.PUBLISHED,
          publishedAt: new Date(),
        },
        {
          slug: 'secret-draft-news',
          title: 'Secret Internal Memo Draft',
          type: NewsType.ANNOUNCEMENT,
          excerpt: 'Confidential draft.',
          bodyMarkdown: 'Never expose publicly.',
          status: ContentStatus.DRAFT,
        },
      ],
    });
  });

  afterAll(async () => {
    await resetTestDatabase(db);
    await db.$disconnect();
  });

  it('excludes DRAFT programs/news, hidden sections/stats, and staff credentials from landing data', async () => {
    const landing = await getPublishedLandingData(db);

    expect(landing.sections.map((s) => s.key)).toEqual(['HERO', 'PROGRAMS']);
    expect(landing.stats.map((s) => s.label)).toEqual(['Visible Stat']);
    expect(landing.programs.map((p) => p.slug)).toEqual(['published-robotics']);
    expect(landing.news.map((n) => n.slug)).toEqual(['published-open-house']);

    const serialized = JSON.stringify(landing);
    expect(serialized).not.toContain('secret-draft-program');
    expect(serialized).not.toContain('Secret Unreleased Program Draft');
    expect(serialized).not.toContain('secret-draft-news');
    expect(serialized).not.toContain('Secret Internal Memo Draft');
    expect(serialized).not.toContain('Secret Hidden Stat');
    expect(serialized).not.toContain('secret-admin@beyondai.edu');
    expect(serialized).not.toContain('super-secret-scrypt-hash-value');
  });

  it('returns null (404) for DRAFT slugs while returning PUBLISHED detail DTOs', async () => {
    expect(await getPublishedProgramBySlug('secret-draft-program', db)).toBeNull();
    expect(await getPublishedNewsBySlug('secret-draft-news', db)).toBeNull();

    const publishedProgram = await getPublishedProgramBySlug('published-robotics', db);
    expect(publishedProgram?.title).toBe('Published Robotics Track');

    const publishedNews = await getPublishedNewsBySlug('published-open-house', db);
    expect(publishedNews?.title).toBe('Published Open House');
  });
});
