import type { Metadata } from 'next'
import { ComingSoonPage } from '@/views/coming-soon-page'
import { buildPageMetadata } from '@/lib/seo'

export const metadata: Metadata = buildPageMetadata({
  title: 'Events',
  description: 'Local events discovery is coming soon on Lanka Offers.',
  path: '/events',
})

export default function Page() {
  return <ComingSoonPage titleKey="comingSoon.eventsTitle" bodyKey="comingSoon.eventsBody" />
}
