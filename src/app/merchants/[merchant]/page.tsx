import type { Metadata } from 'next'
import { MerchantDetailPage } from '@/views/merchant-detail-page'
import { buildPageMetadata } from '@/lib/seo'
import { getPublicApiBase } from '@/lib/site'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ merchant: string }>
}): Promise<Metadata> {
  const { merchant: raw } = await params
  const merchant = decodeURIComponent(raw)
  let offerCount: number | null = null
  try {
    const res = await fetch(
      `${getPublicApiBase()}/api/merchants/${encodeURIComponent(merchant)}/offers?limit=1`,
      { next: { revalidate: 600 }, headers: { Accept: 'application/json' } }
    )
    if (res.ok) {
      const body = (await res.json()) as { total?: number }
      if (typeof body.total === 'number') offerCount = body.total
    }
  } catch {
    // soft-fail metadata
  }

  const description =
    offerCount != null
      ? `Browse ${offerCount} current bank card offer${offerCount === 1 ? '' : 's'} at ${merchant} across Sri Lankan banks.`
      : `Browse current bank card offers at ${merchant} across Sri Lankan banks on Lanka Offers.`

  return buildPageMetadata({
    title: `${merchant} offers`,
    description: description.slice(0, 160),
    path: `/merchants/${encodeURIComponent(merchant)}`,
  })
}

export default async function Page({
  params,
}: {
  params: Promise<{ merchant: string }>
}) {
  const resolvedParams = await params
  return <MerchantDetailPage params={resolvedParams} />
}
