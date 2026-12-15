import fs from 'node:fs';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';

function loadTestEnv(): void {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return;

  const content = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

export function createTestPrismaClient(): PrismaClient {
  loadTestEnv();
  const url = process.env.TEST_DATABASE_URL;
  if (!url) {
    throw new Error('TEST_DATABASE_URL is required to run database integration tests.');
  }
  return new PrismaClient({
    datasources: {
      db: { url },
    },
  });
}

export async function resetTestDatabase(db: PrismaClient): Promise<void> {
  await db.$transaction([
    db.contactInquiry.deleteMany(),
    db.analyticsEvent.deleteMany(),
    db.auditLog.deleteMany(),
    db.mediaAsset.deleteMany(),
    db.mediaFolder.deleteMany(),
    db.newsItem.deleteMany(),
    db.program.deleteMany(),
    db.campusStat.deleteMany(),
    db.landingSection.deleteMany(),
    db.siteSettings.deleteMany(),
    db.session.deleteMany(),
    db.account.deleteMany(),
    db.verification.deleteMany(),
    db.user.deleteMany(),
  ]);
}
