import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  output: 'standalone',
  sassOptions: {
    silenceDeprecations: ['mixed-decls', 'color-functions', 'global-builtin', 'import'],
  },
  images: {
    remotePatterns: [{ hostname: 's.gravatar.com' }, { hostname: 'cdn.auth0.com' }],
  },
};

export default withNextIntl(nextConfig);
