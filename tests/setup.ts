import fs from 'node:fs';
import path from 'node:path';
import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

// Load local .env variables for tests and bind DATABASE_URL to TEST_DATABASE_URL
// so every server module and API route runs strictly against the isolated test database.
const envPath = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envPath)) {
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

if (process.env.TEST_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
}

// Allow server-only DAL modules to be unit-tested cleanly inside Vitest
vi.mock('server-only', () => ({}));

// Silence jsdom's unimplemented canvas getContext warning while keeping canvas rendering graceful
if (typeof HTMLCanvasElement !== 'undefined') {
  Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
    configurable: true,
    value: () => null,
  });
}
