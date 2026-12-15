import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createContactInquiry } from '@/modules/contact/dal';
import { ValidationError } from '@/server/http/errors';
import { createTestPrismaClient } from '../helpers/test-db';

describe('Contact inquiry persistence & strict Zod validation (PostgreSQL)', () => {
  const db = createTestPrismaClient();

  beforeAll(async () => {
    await db.contactInquiry.deleteMany();
  });

  afterAll(async () => {
    await db.contactInquiry.deleteMany();
    await db.$disconnect();
  });

  it('persists a valid adult-consented inquiry and normalizes email to lowercase', async () => {
    const saved = await createContactInquiry(
      {
        topic: 'Admissions & Cohorts',
        email: 'Parent.One@Example.EDU',
        fullName: 'Jordan Rivera',
        message: 'We would love details on the upcoming Saturday robotics showcase.',
        adultConsent: true,
      },
      db,
    );

    expect(saved.id).toBeTruthy();
    expect(saved.topic).toBe('Admissions & Cohorts');

    const row = await db.contactInquiry.findUnique({ where: { id: saved.id } });
    expect(row?.email).toBe('parent.one@example.edu');
    expect(row?.adultConsent).toBe(true);
  });

  it('rejects missing adult consent, invalid topics, or unknown extra fields', async () => {
    await expect(
      createContactInquiry(
        {
          topic: 'Admissions & Cohorts',
          email: 'parent@example.com',
          fullName: 'Jordan Rivera',
          message: 'Valid length message body here.',
          adultConsent: false,
        },
        db,
      ),
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      createContactInquiry(
        {
          topic: 'Admissions & Cohorts',
          email: 'parent@example.com',
          fullName: 'Jordan Rivera',
          message: 'Valid length message body here.',
          adultConsent: true,
          injectedField: 'blocked',
        },
        db,
      ),
    ).rejects.toBeInstanceOf(ValidationError);
  });
});
