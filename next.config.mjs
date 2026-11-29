/** @type {import('next').NextConfig} */
const apiTarget =
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.VITE_API_BASE_URL ||
  'https://api.lanka-offers.me'

/**
 * Consumer engagement (banners / submit-offer) currently lives on the admin
 * public routes. Prefer a dedicated host when set; otherwise fall through to
 * the same public API rewrite (soft-fail in the client if endpoints 404).
 */
const engagementTarget =
  process.env.NEXT_PUBLIC_ENGAGEMENT_API_URL ||
  process.env.ENGAGEMENT_API_URL ||
  apiTarget

const nextConfig = {
  // The e2e suite builds into its own directory so it never disturbs a dev build.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  reactStrictMode: true,
  images: {
    unoptimized: true,
  },
  async rewrites() {
    return [
      {
        source: '/api/public/:path*',
        destination: `${engagementTarget.replace(/\/+$/, '')}/api/public/:path*`,
      },
      {
        source: '/api/:path*',
        destination: `${apiTarget.replace(/\/+$/, '')}/api/:path*`,
      },
    ]
  },
}

export default nextConfig
