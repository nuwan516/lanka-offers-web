import type { Metadata } from 'next'
import { ComingSoonPage } from '@/views/coming-soon-page'
import { buildPageMetadata } from '@/lib/seo'

export const metadata: Metadata = buildPageMetadata({
  title: 'Places',
  description: 'Places and attractions discovery is coming soon on Lanka Offers.',
  path: '/places',
})

export default function Page() {
  return <ComingSoonPage titleKey="comingSoon.placesTitle" bodyKey="comingSoon.placesBody" />
}
