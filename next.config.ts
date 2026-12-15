import type { NextConfig } from 'next';
import { buildSecurityHeaders } from './src/server/security/headers';

const nextConfig: NextConfig = {
  // Enable standalone output for Docker builds without slowing Windows local builds
  output: process.env.NEXT_OUTPUT_STANDALONE === 'true' ? 'standalone' : undefined,
  poweredByHeader: false,
  experimental: {
    optimizePackageImports: ['lucide-react', 'react-markdown'],
    staleTimes: {
      dynamic: 30,
      static: 180,
    },
  },
  async headers() {
    const isProduction = process.env.NODE_ENV === 'production';
    return [
      {
        source: '/:path*',
        headers: buildSecurityHeaders({ isProduction }),
      },
    ];
  },
};

export default nextConfig;
