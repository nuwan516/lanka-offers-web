import type { MetadataRoute } from 'next'
import { BANKS } from '@/lib/banks'
import { PLACES } from '@/lib/places'
import { slugify } from '@/lib/slugs'
import { absoluteUrl, getPublicApiBase } from '@/lib/site'

interface OfferRow {
  id: string
  updated_at?: string
  category?: string | null
}

interface MerchantRow {
  name: string
  category?: string | null
}

async function fetchJson<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${getPublicApiBase()}${path}`, {
      next: { revalidate: 3600 },
      headers: { Accept: 'application/json' },
    })
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    '',
    '/explore',
    '/nearby',
    '/merchants',
    '/about',
    '/privacy',
    '/preferences',
    '/events',
    '/places',
    '/businesses',
  ].map((path) => ({
    url: absoluteUrl(path || '/'),
    changeFrequency: path === '' || path === '/explore' ? 'daily' : 'weekly',
    priority: path === '' ? 1 : 0.7,
  }))

  const bankEntries: MetadataRoute.Sitemap = BANKS.map((bank) => ({
    url: absoluteUrl(`/banks/${bank.code}`),
    changeFrequency: 'daily',
    priority: 0.75,
  }))

  // A town with no offers around it is an empty page, so search engines are not sent there.
  const townTotals = await Promise.all(
    PLACES.map((p) => fetchJson<{ total?: number }>(`/api/offers/nearby?lat=${p.lat}&lng=${p.lng}&radius=25&limit=1`))
  )
  const townEntries: MetadataRoute.Sitemap = PLACES.filter((_, i) => townTotals[i]?.total).map((p) => ({
    url: absoluteUrl(`/nearby/${p.slug}`),
    changeFrequency: 'daily',
    priority: 0.75,
  }))

  const offersPayload = await fetchJson<{ items?: OfferRow[]; total?: number }>(
    '/api/offers?limit=500&offset=0'
  )
  const offerEntries: MetadataRoute.Sitemap = (offersPayload?.items ?? []).map((offer) => ({
    url: absoluteUrl(`/offers/${offer.id}`),
    lastModified: offer.updated_at ? new Date(offer.updated_at) : undefined,
    changeFrequency: 'daily',
    priority: 0.8,
  }))

  const categorySet = new Set<string>()
  for (const offer of offersPayload?.items ?? []) {
    if (offer.category?.trim()) categorySet.add(offer.category.trim())
  }

  // Paginate remaining offers if the catalogue is larger than one page.
  const total = offersPayload?.total ?? offerEntries.length
  if (total > 500) {
    for (let offset = 500; offset < total && offset < 5000; offset += 500) {
      const page = await fetchJson<{ items?: OfferRow[] }>(
        `/api/offers?limit=500&offset=${offset}`
      )
      for (const offer of page?.items ?? []) {
        offerEntries.push({
          url: absoluteUrl(`/offers/${offer.id}`),
          lastModified: offer.updated_at ? new Date(offer.updated_at) : undefined,
          changeFrequency: 'daily',
          priority: 0.8,
        })
        if (offer.category?.trim()) categorySet.add(offer.category.trim())
      }
    }
  }

  const merchantsPayload = await fetchJson<MerchantRow[] | { items?: MerchantRow[] }>(
    '/api/merchants'
  )
  const merchants = Array.isArray(merchantsPayload)
    ? merchantsPayload
    : (merchantsPayload?.items ?? [])
  const merchantEntries: MetadataRoute.Sitemap = merchants
    .filter((m) => m.name?.trim())
    .map((m) => ({
      url: absoluteUrl(`/merchants/${encodeURIComponent(m.name)}`),
      changeFrequency: 'weekly',
      priority: 0.6,
    }))
  for (const m of merchants) {
    if (m.category?.trim()) categorySet.add(m.category.trim())
  }

  const categoryEntries: MetadataRoute.Sitemap = [...categorySet]
    .map((name) => slugify(name))
    .filter(Boolean)
    .map((slug) => ({
      url: absoluteUrl(`/categories/${slug}`),
      changeFrequency: 'daily' as const,
      priority: 0.7,
    }))

  return [...staticRoutes, ...bankEntries, ...townEntries, ...categoryEntries, ...offerEntries, ...merchantEntries]
}
