import { Suspense } from 'react'
import type { Metadata } from 'next'
import { OfferDetailPage } from '@/views/offer-detail-page'
import { Skeleton } from '@/components/ui/skeleton'
import { getPublicApiBase } from '@/lib/site'
import { buildPageMetadata } from '@/lib/seo'
import { getDisplayTitle, isJunkOfferLabel } from '@/lib/offers'

interface OfferMeta {
  id: string
  title?: string
  merchant_name?: string | null
  canonical_merchant?: string | null
  bank?: string
  discount_percentage?: string | null
  description?: string | null
  image_url?: string | null
}

async function loadOffer(id: string): Promise<OfferMeta | null> {
  try {
    const res = await fetch(`${getPublicApiBase()}/api/offers/${encodeURIComponent(id)}`, {
      next: { revalidate: 300 },
      headers: { Accept: 'application/json' },
    })
    if (!res.ok) return null
    return (await res.json()) as OfferMeta
  } catch {
    return null
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const offer = await loadOffer(id)
  if (!offer) {
    return buildPageMetadata({
      title: 'Offer',
      description: 'Bank card offer details on Lanka Offers.',
      path: `/offers/${id}`,
    })
  }

  const merchantRaw = offer.canonical_merchant || offer.merchant_name || 'Merchant'
  const merchant = isJunkOfferLabel(merchantRaw) ? 'Merchant' : merchantRaw
  const discount = offer.discount_percentage ? `${offer.discount_percentage}`.replace(/%$/, '') : null
  const displayTitle = getDisplayTitle({
    title: offer.title,
    description: offer.description,
    merchant_name: offer.merchant_name,
    canonical_merchant: offer.canonical_merchant,
  } as Parameters<typeof getDisplayTitle>[0])
  const title = discount ? `${discount}% off at ${merchant}` : displayTitle || merchant
  const description =
    offer.description?.trim() ||
    `${displayTitle || 'Bank card offer'} from ${offer.bank || 'a Sri Lankan bank'}. Check validity and terms on Lanka Offers.`

  return buildPageMetadata({
    title,
    description: description.slice(0, 160),
    path: `/offers/${offer.id}`,
    image: offer.image_url,
  })
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const resolvedParams = await params

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl space-y-4 px-4 py-6">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-32 w-full rounded-lg" />
          <Skeleton className="h-48 w-full rounded-lg" />
        </div>
      }
    >
      <OfferDetailPage params={resolvedParams} />
    </Suspense>
  )
}
