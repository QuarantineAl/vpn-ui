import type { NextConfig } from 'next';

// The toolkit's Next.js setup (toolkit/README.md "Next.js setup").
const nextConfig: NextConfig = {
  output: 'standalone',
  images: { unoptimized: true },
  transpilePackages: [
    'react-native-web',
    '@tamagui/core',
    '@quarantineal/ui',
    '@quarantineal/icons',
    '@quarantineal/design-tokens',
  ],
  // The New profile page shows a private key once; browsers must not keep it.
  async headers() {
    return [{ source: '/new', headers: [{ key: 'Cache-Control', value: 'no-store' }] }];
  },
  turbopack: {
    resolveAlias: { 'react-native': 'react-native-web' },
    resolveExtensions: [
      '.web.tsx', '.web.ts', '.web.jsx', '.web.js',
      '.tsx', '.ts', '.jsx', '.js', '.mjs', '.json',
    ],
  },
};

export default nextConfig;
