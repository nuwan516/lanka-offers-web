import { env } from '@/config/env'

/** Absolute site origin for sitemap, canonicals, and Open Graph. */
export function getSiteUrl(): string {
  const fromEnv =
    (typeof process !== 'undefined' &&
      (process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL)) ||
    ''
  const raw = (fromEnv || 'https://lanka-offers.me').replace(/\/+$/, '')
  return raw
}

export function absoluteUrl(path: string): string {
  const base = getSiteUrl()
  if (!path) return base
  return path.startsWith('/') ? `${base}${path}` : `${base}/${path}`
}

/** API base for server-side fetches (sitemap / metadata). */
export function getPublicApiBase(): string {
  return (
    env.apiBaseUrl ||
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    'https://api.lanka-offers.me'
  ).replace(/\/+$/, '')
}
