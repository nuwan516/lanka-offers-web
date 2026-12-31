import type { Metadata } from 'next'
import { NearbyPage } from '@/views/nearby-page'
import { buildPageMetadata } from '@/lib/seo'
import { findPlace, PLACES } from '@/lib/places'

export const dynamicParams = false

export function generateStaticParams() {
  return PLACES.map((p) => ({ city: p.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ city: string }> }): Promise<Metadata> {
  const { en, slug } = findPlace((await params).city)!
  return buildPageMetadata({
    title: `Bank card offers near ${en}`,
    description: `Credit and debit card offers at shops, restaurants and hotels around ${en}, nearest first, with distance, map and directions.`,
    path: `/nearby/${slug}`,
  })
}

// The view reads the town from the address, because choosing another one changes it in place.
export default function Page() {
  return <NearbyPage />
}
