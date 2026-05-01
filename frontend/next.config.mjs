// next.config.mjs
import createNextIntlPlugin from 'next-intl/plugin';

// Specify the path to your request config
const withNextIntl = createNextIntlPlugin(
  './src/i18n/config.ts'  // adjust this path as needed
);

/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
};

export default withNextIntl(nextConfig);