/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@cms/core'],
  images: {
    remotePatterns: [{ protocol: 'https', hostname: 'cdn.sanity.io' }],
  },
};

export default nextConfig;
