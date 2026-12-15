export interface SecurityHeaderEntry {
  key: string;
  value: string;
}

export interface SecurityHeaderOptions {
  isProduction: boolean;
}

/**
 * Global HTTP security headers applied to every route.
 * Kept pure so next.config.ts and unit tests share one source of truth.
 */
export function buildSecurityHeaders({ isProduction }: SecurityHeaderOptions): SecurityHeaderEntry[] {
  const scriptSrc = isProduction
    ? "script-src 'self' 'unsafe-inline'"
    : "script-src 'self' 'unsafe-inline' 'unsafe-eval'";

  const cspDirectives = [
    "default-src 'self'",
    scriptSrc,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' https: data: blob:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ];

  if (isProduction) {
    cspDirectives.push('upgrade-insecure-requests');
  }

  return [
    {
      key: 'Content-Security-Policy',
      value: cspDirectives.join('; '),
    },
    {
      key: 'X-Frame-Options',
      value: 'DENY',
    },
    {
      key: 'X-Content-Type-Options',
      value: 'nosniff',
    },
    {
      key: 'Referrer-Policy',
      value: 'strict-origin-when-cross-origin',
    },
    {
      key: 'Permissions-Policy',
      value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
    },
  ];
}
