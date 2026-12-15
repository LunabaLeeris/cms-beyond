import { Role, SectionKey } from '@prisma/client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GET as getSettingsRoute, PATCH as patchSettingsRoute } from '@/app/api/v1/admin/settings/route';
import {
  GET as getStatsRoute,
  POST as postStatsRoute,
  PUT as putStatsRoute,
} from '@/app/api/v1/admin/stats/route';
import { getPublishedLandingData } from '@/modules/public/dal';
import {
  createAdminStat,
  deleteAdminStat,
  getAdminSettings,
  replaceAdminStats,
  updateAdminSettings,
} from '@/modules/settings/dal';
import type { StaffSessionUser } from '@/server/auth/guard';
import { ForbiddenError } from '@/server/http/errors';
import { createTestPrismaClient, resetTestDatabase } from '../helpers/test-db';

const db = createTestPrismaClient();

let adminActor: StaffSessionUser;
let editorActor: StaffSessionUser;

describe('Site Settings & Campus Stats RBAC and PostgreSQL persistence', () => {
  beforeAll(async () => {
    await resetTestDatabase(db);

    const admin = await db.user.create({
      data: {
        name: 'Campus Admin',
        email: 'settings-admin@beyondai.edu',
        role: Role.ADMIN,
        isActive: true,
      },
    });
    const editor = await db.user.create({
      data: {
        name: 'Campus Editor',
        email: 'settings-editor@beyondai.edu',
        role: Role.EDITOR,
        isActive: true,
      },
    });

    adminActor = {
      id: admin.id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
      isActive: admin.isActive,
    };
    editorActor = {
      id: editor.id,
      name: editor.name,
      email: editor.email,
      role: editor.role,
      isActive: editor.isActive,
    };

    await db.landingSection.createMany({
      data: [
        { key: SectionKey.ANNOUNCEMENT, label: 'Announcement', isVisible: true, sortOrder: 0 },
        { key: SectionKey.HERO, label: 'Hero', isVisible: true, sortOrder: 1 },
        { key: SectionKey.STATS, label: 'Stats', isVisible: true, sortOrder: 2 },
      ],
    });
  });

  afterAll(async () => {
    await resetTestDatabase(db);
    await db.$disconnect();
  });

  it('rejects unauthenticated requests to /api/v1/admin/settings and /stats with 401', async () => {
    const getSettingsRes = await getSettingsRoute(
      new Request('http://localhost:3000/api/v1/admin/settings'),
    );
    expect(getSettingsRes.status).toBe(401);

    const patchSettingsRes = await patchSettingsRoute(
      new Request('http://localhost:3000/api/v1/admin/settings', {
        method: 'PATCH',
        headers: {
          host: 'localhost:3000',
          origin: 'http://localhost:3000',
          'content-type': 'application/json',
        },
        body: JSON.stringify({ schoolName: 'Hijacked' }),
      }),
    );
    expect(patchSettingsRes.status).toBe(401);

    const getStatsRes = await getStatsRoute(new Request('http://localhost:3000/api/v1/admin/stats'));
    expect(getStatsRes.status).toBe(401);

    const postStatsRes = await postStatsRoute(
      new Request('http://localhost:3000/api/v1/admin/stats', {
        method: 'POST',
        headers: {
          host: 'localhost:3000',
          origin: 'http://localhost:3000',
          'content-type': 'application/json',
        },
        body: JSON.stringify({ value: '99%', label: 'Test' }),
      }),
    );
    expect(postStatsRes.status).toBe(401);

    const putStatsRes = await putStatsRoute(
      new Request('http://localhost:3000/api/v1/admin/stats', {
        method: 'PUT',
        headers: {
          host: 'localhost:3000',
          origin: 'http://localhost:3000',
          'content-type': 'application/json',
        },
        body: JSON.stringify({ stats: [] }),
      }),
    );
    expect(putStatsRes.status).toBe(401);
  });

  it('blocks EDITOR users with 403 Forbidden across settings and stats DAL mutations', async () => {
    await expect(getAdminSettings(editorActor, db)).rejects.toThrow(ForbiddenError);

    await expect(
      updateAdminSettings(
        {
          schoolName: 'Unauthorized Change',
          tagline: 'Unauthorized',
          contactEmail: 'editor@beyondai.edu',
          announcementEnabled: false,
          announcementLinkUrl: null,
          heroHeadline: 'Unauthorized Hero Headline',
          heroSubheadline: 'Unauthorized subheadline text for testing.',
          heroPrimaryCtaLabel: 'Explore',
          heroPrimaryCtaUrl: '#programs',
          heroSecondaryCtaUrl: null,
          heroImageUrl: null,
          aboutHeading: 'About Us',
          aboutBody: 'Unauthorized body text for testing.',
          admissionsCtaLabel: 'Apply',
          admissionsCtaUrl: '#programs',
        },
        editorActor,
        db,
      ),
    ).rejects.toThrow(ForbiddenError);

    await expect(
      createAdminStat(
        { value: '50%', label: 'Unauthorized Stat', isVisible: true, sortOrder: 0 },
        editorActor,
        db,
      ),
    ).rejects.toThrow(ForbiddenError);

    await expect(replaceAdminStats({ stats: [] }, editorActor, db)).rejects.toThrow(ForbiddenError);
    await expect(deleteAdminStat('stat-nonexistent', editorActor, db)).rejects.toThrow(
      ForbiddenError,
    );
  });

  it('allows ADMIN to update SiteSettings and CampusStats, logs AuditLog, and syncs Public DAL', async () => {
    const savedSettings = await updateAdminSettings(
      {
        schoolName: 'Beyond AI University',
        tagline: 'Designing the Future Beyond AI',
        contactEmail: 'admissions@beyondai.edu',
        contactPhone: '(555) 100-2000',
        campusAddress: '420 Innovation Way',
        announcementEnabled: true,
        announcementText: 'Summer 2026 Robotics Lab Registration Open',
        announcementLinkLabel: 'Learn More',
        announcementLinkUrl: '/news/open-house',
        heroEyebrow: 'Ages 8-18',
        heroHeadline: 'Empowering Young Builders Beyond AI',
        heroSubheadline: 'Hands-on robotics, computing fundamentals, and ethical technology.',
        heroPrimaryCtaLabel: 'Explore Tracks',
        heroPrimaryCtaUrl: '#programs',
        heroSecondaryCtaLabel: 'Open House',
        heroSecondaryCtaUrl: '/news/open-house',
        heroImageUrl: 'https://beyondai.edu/campus.jpg',
        heroImageAlt: 'Students in robotics lab',
        aboutHeading: 'Our Mission',
        aboutBody: 'Building durable engineering intuition and critical thinking for kids.',
        admissionsCtaLabel: 'Explore Programs',
        admissionsCtaUrl: '#programs',
        footerNote: '© 2026 Beyond AI University',
      },
      adminActor,
      db,
    );

    expect(savedSettings.heroHeadline).toBe('Empowering Young Builders Beyond AI');

    const stat1 = await createAdminStat(
      { value: '98%', label: 'Parent Satisfaction', isVisible: true, sortOrder: 0 },
      adminActor,
      db,
    );
    expect(stat1.value).toBe('98%');

    const batch = await replaceAdminStats(
      {
        stats: [
          { id: stat1.id, value: '99%', label: 'Parent Satisfaction', isVisible: true, sortOrder: 0 },
          { value: '12:1', label: 'Mentor Ratio', isVisible: true, sortOrder: 1 },
          { value: '0', label: 'Hidden Metric', isVisible: false, sortOrder: 2 },
        ],
      },
      adminActor,
      db,
    );

    expect(batch).toHaveLength(3);

    const publicData = await getPublishedLandingData(db);
    expect(publicData.settings.heroHeadline).toBe('Empowering Young Builders Beyond AI');
    expect(publicData.settings.announcementText).toBe('Summer 2026 Robotics Lab Registration Open');
    // Public DAL excludes hidden stat
    expect(publicData.stats.map((s) => `${s.value} ${s.label}`)).toEqual([
      '99% Parent Satisfaction',
      '12:1 Mentor Ratio',
    ]);

    const auditActions = (
      await db.auditLog.findMany({
        where: { actorId: adminActor.id },
        select: { action: true },
      })
    ).map((a) => a.action);

    expect(auditActions).toContain('SETTINGS_UPDATED');
    expect(auditActions).toContain('STAT_CREATED');
    expect(auditActions).toContain('STATS_UPDATED');
  });
});
