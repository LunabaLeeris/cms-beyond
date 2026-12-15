import 'server-only';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { prisma } from '@/server/db/prisma';

const isProduction = process.env.NODE_ENV === 'production';
const isBuildPhase = process.env.NEXT_PHASE === 'phase-production-build';

const appUrl = process.env.BETTER_AUTH_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
const authSecret = process.env.BETTER_AUTH_SECRET;

if (isProduction && !isBuildPhase && (!authSecret || authSecret.length < 32)) {
  throw new Error('BETTER_AUTH_SECRET must be configured with at least 32 characters in production.');
}

export const AUTH_COOKIE_PREFIX = 'beyond_ai';

export const auth = betterAuth({
  appName: 'Beyond AI University CMS',
  basePath: '/api/v1/auth',
  baseURL: appUrl,
  secret: authSecret ?? 'local-dev-only-secret-change-in-env-min-32-chars',
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: 12,
    maxPasswordLength: 128,
  },
  session: {
    expiresIn: 60 * 60 * 24, // 24 hours
    updateAge: 60 * 60, // refresh every hour of activity
  },
  user: {
    additionalFields: {
      role: {
        type: 'string',
        required: false,
        defaultValue: 'EDITOR',
        input: false,
      },
      isActive: {
        type: 'boolean',
        required: false,
        defaultValue: true,
        input: false,
      },
    },
  },
  trustedOrigins: [appUrl, 'http://localhost:3000', 'http://127.0.0.1:3000'],
  advanced: {
    cookiePrefix: AUTH_COOKIE_PREFIX,
    useSecureCookies: isProduction,
    defaultCookieAttributes: {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: isProduction,
    },
  },
});
