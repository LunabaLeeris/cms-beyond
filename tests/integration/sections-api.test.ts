import { Role, SectionKey } from '@prisma/client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GET as getAdminSections, PATCH as patchAdminSections } from '@/app/api/v1/admin/sections/route';
import { getPublishedLandingData } from '@/modules/public/dal';
import { listAdminSections, updateLandingSections } from '@/modules/sections/dal';
import type { StaffSessionUser } from '@/server/auth/guard';
import { createTestPrismaClient, resetTestDatabase } from '../helpers/test-db';

const db = createTestPrismaClient();

let testActor: StaffSessionUser;

describe('Landing Sections API auth & PostgreSQL persistence', () => {
  beforeAll(async () => {
    await resetTestDatabase(db);

    const user = await db.user.create({
      data: {
        name: 'Layout Editor',
        email: 'sections-editor@beyondai.edu',
        role: Role.EDITOR,
        isActive: true,
      },
    });

    testActor = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
    };

    await db.landingSection.createMany({
      data: [
        { key: SectionKey.ANNOUNCEMENT, label: 'Announcement Banner', isVisible: true, sortOrder: 0 },
        { key: SectionKey.HERO, label: 'Hero Banner', isVisible: true, sortOrder: 1 },
        { key: SectionKey.STATS, label: 'Campus Metrics Strip', isVisible: true, sortOrder: 2 },
        { key: SectionKey.PROGRAMS, label: 'Featured Programs', heading: 'Tracks', isVisible: true, sortOrder: 3 },
        { key: SectionKey.NEWS, label: 'News & Events', heading: 'Updates', isVisible: true, sortOrder: 4 },
        { key: SectionKey.ABOUT_CTA, label: 'About CTA', isVisible: true, sortOrder: 5 },
      ],
    });
  });

  afterAll(async () => {
    await resetTestDatabase(db);
    await db.$disconnect();
  });

  it('rejects unauthenticated GET and PATCH calls to /api/v1/admin/sections with 401', async () => {
    const getRes = await getAdminSections(new Request('http://localhost:3000/api/v1/admin/sections'));
    expect(getRes.status).toBe(401);

    const patchRes = await patchAdminSections(
      new Request('http://localhost:3000/api/v1/admin/sections', {
        method: 'PATCH',
        headers: {
          host: 'localhost:3000',
          origin: 'http://localhost:3000',
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          sections: [{ key: 'HERO', isVisible: true, sortOrder: 0 }],
        }),
      }),
    );
    expect(patchRes.status).toBe(401);
  });

  it('atomically updates visibility, ordering, and copy, logs to AuditLog, and updates Public DAL', async () => {
    const updated = await updateLandingSections(
      {
        sections: [
          { key: 'ANNOUNCEMENT', isVisible: true, sortOrder: 0 },
          { key: 'HERO', isVisible: true, sortOrder: 1 },
          { key: 'STATS', isVisible: false, sortOrder: 2 },
          {
            key: 'NEWS',
            heading: 'Campus Highlights',
            subtitle: 'Latest workshops and announcements',
            isVisible: true,
            sortOrder: 3,
          },
          {
            key: 'PROGRAMS',
            heading: 'Youth Tech Studios',
            subtitle: 'Ages 8-18 pathways',
            isVisible: true,
            sortOrder: 4,
          },
          { key: 'ABOUT_CTA', isVisible: true, sortOrder: 5 },
        ],
      },
      testActor,
      db,
    );

    expect(updated.map((s) => s.key)).toEqual([
      'ANNOUNCEMENT',
      'HERO',
      'STATS',
      'NEWS',
      'PROGRAMS',
      'ABOUT_CTA',
    ]);

    const adminList = await listAdminSections(db);
    expect(adminList.find((s) => s.key === 'STATS')?.isVisible).toBe(false);
    expect(adminList.find((s) => s.key === 'PROGRAMS')?.heading).toBe('Youth Tech Studios');

    // Public DAL omits hidden STATS and returns NEWS before PROGRAMS
    const publicData = await getPublishedLandingData(db);
    expect(publicData.sections.map((s) => s.key)).toEqual([
      'ANNOUNCEMENT',
      'HERO',
      'NEWS',
      'PROGRAMS',
      'ABOUT_CTA',
    ]);

    // AuditLog recorded the mutation
    const auditEntry = await db.auditLog.findFirst({
      where: { action: 'SECTIONS_UPDATED', actorId: testActor.id },
      orderBy: { createdAt: 'desc' },
    });
    expect(auditEntry).not.toBeNull();
    expect(auditEntry?.summary).toContain('5/6 sections visible');
  });
});
