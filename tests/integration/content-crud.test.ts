import { Role } from '@prisma/client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GET as getNewsRoute, POST as postNewsRoute } from '@/app/api/v1/admin/news/route';
import {
  GET as getProgramsRoute,
  POST as postProgramsRoute,
} from '@/app/api/v1/admin/programs/route';
import {
  createAdminNews,
  deleteAdminNews,
  updateAdminNews,
} from '@/modules/news/dal';
import {
  createAdminProgram,
  deleteAdminProgram,
  updateAdminProgram,
} from '@/modules/programs/dal';
import {
  getPublishedLandingData,
  getPublishedNewsBySlug,
  getPublishedProgramBySlug,
} from '@/modules/public/dal';
import type { StaffSessionUser } from '@/server/auth/guard';
import { ConflictError } from '@/server/http/errors';
import { createTestPrismaClient, resetTestDatabase } from '../helpers/test-db';

const db = createTestPrismaClient();

let editorActor: StaffSessionUser;

describe('Programs & News/Events CRUD lifecycle, 409 slug checks, and AuditLog', () => {
  beforeAll(async () => {
    await resetTestDatabase(db);

    const user = await db.user.create({
      data: {
        name: 'Content Editor',
        email: 'content-editor@beyondai.edu',
        role: Role.EDITOR,
        isActive: true,
      },
    });

    editorActor = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
    };
  });

  afterAll(async () => {
    await resetTestDatabase(db);
    await db.$disconnect();
  });

  it('rejects unauthenticated requests to Programs and News admin routes with 401', async () => {
    expect((await getProgramsRoute(new Request('http://localhost:3000/api/v1/admin/programs'))).status).toBe(401);
    expect(
      (
        await postProgramsRoute(
          new Request('http://localhost:3000/api/v1/admin/programs', {
            method: 'POST',
            headers: {
              host: 'localhost:3000',
              origin: 'http://localhost:3000',
              'content-type': 'application/json',
            },
            body: JSON.stringify({ title: 'Unauthorized' }),
          }),
        )
      ).status,
    ).toBe(401);

    expect((await getNewsRoute(new Request('http://localhost:3000/api/v1/admin/news'))).status).toBe(401);
    expect(
      (
        await postNewsRoute(
          new Request('http://localhost:3000/api/v1/admin/news', {
            method: 'POST',
            headers: {
              host: 'localhost:3000',
              origin: 'http://localhost:3000',
              'content-type': 'application/json',
            },
            body: JSON.stringify({ title: 'Unauthorized' }),
          }),
        )
      ).status,
    ).toBe(401);
  });

  it('runs full Program Create (Draft) -> 409 Duplicate -> Publish -> Unpublish -> Delete with AuditLog', async () => {
    const draft = await createAdminProgram(
      {
        title: 'Embedded Microcontrollers Studio',
        ageGroup: 'Ages 11-14',
        summary: 'Build interactive sensor boards and real embedded firmware.',
        bodyMarkdown: '## Syllabus\n- Circuits\n- C++ & Python basics',
        duration: '12 Weeks',
        format: 'Campus Lab',
        imageUrl: null,
        imageAlt: null,
        status: 'DRAFT',
        isFeatured: false,
        sortOrder: 0,
      },
      editorActor,
      db,
    );

    expect(draft.slug).toBe('embedded-microcontrollers-studio');
    expect(draft.status).toBe('DRAFT');

    // Draft is invisible to Public DAL
    expect(await getPublishedProgramBySlug(draft.slug, db)).toBeNull();

    // Duplicate slug raises 409 ConflictError
    await expect(
      createAdminProgram(
        {
          title: 'Embedded Microcontrollers Studio',
          ageGroup: 'Ages 11-14',
          summary: 'Duplicate program attempt with identical auto-slug.',
          bodyMarkdown: '## Duplicate\nShould fail with 409.',
          imageUrl: null,
          status: 'DRAFT',
          isFeatured: false,
          sortOrder: 1,
        },
        editorActor,
        db,
      ),
    ).rejects.toThrow(ConflictError);

    // Publish -> becomes visible in Public DAL
    const published = await updateAdminProgram(
      draft.id,
      { status: 'PUBLISHED' },
      editorActor,
      db,
    );
    expect(published.status).toBe('PUBLISHED');
    expect(published.publishedAt).not.toBeNull();
    expect((await getPublishedProgramBySlug(draft.slug, db))?.title).toBe(
      'Embedded Microcontrollers Studio',
    );

    // Unpublish -> hidden again
    const reverted = await updateAdminProgram(draft.id, { status: 'DRAFT' }, editorActor, db);
    expect(reverted.status).toBe('DRAFT');
    expect(await getPublishedProgramBySlug(draft.slug, db)).toBeNull();

    // Delete
    await deleteAdminProgram(draft.id, editorActor, db);

    const actions = (
      await db.auditLog.findMany({
        where: { entityType: 'Program', actorId: editorActor.id },
        select: { action: true },
      })
    ).map((a) => a.action);

    expect(actions).toEqual(
      expect.arrayContaining([
        'PROGRAM_CREATED',
        'PROGRAM_PUBLISHED',
        'PROGRAM_UNPUBLISHED',
        'PROGRAM_DELETED',
      ]),
    );
  });

  it('runs full News Create (Draft) -> 409 Duplicate -> Publish -> Delete with Public DAL sync', async () => {
    const draft = await createAdminNews(
      {
        title: 'Fall Family Makers Expo',
        type: 'EVENT',
        excerpt: 'Join students for live robotics and web engineering showcases.',
        bodyMarkdown: '## Schedule\n- 10:00 AM Robotics demos',
        eventDate: '2026-10-12',
        eventLocation: 'Main Hall',
        imageUrl: null,
        imageAlt: null,
        status: 'DRAFT',
        isFeatured: true,
      },
      editorActor,
      db,
    );

    expect(draft.slug).toBe('fall-family-makers-expo');
    expect(await getPublishedNewsBySlug(draft.slug, db)).toBeNull();

    await expect(
      createAdminNews(
        {
          title: 'Fall Family Makers Expo',
          type: 'EVENT',
          excerpt: 'Duplicate post attempt.',
          bodyMarkdown: 'Should fail with 409.',
          eventDate: null,
          imageUrl: null,
          status: 'DRAFT',
          isFeatured: false,
        },
        editorActor,
        db,
      ),
    ).rejects.toThrow(ConflictError);

    await updateAdminNews(draft.id, { status: 'PUBLISHED' }, editorActor, db);

    const publicLanding = await getPublishedLandingData(db);
    expect(publicLanding.news.some((n) => n.slug === draft.slug)).toBe(true);

    await deleteAdminNews(draft.id, editorActor, db);
    expect(await getPublishedNewsBySlug(draft.slug, db)).toBeNull();
  });
});
