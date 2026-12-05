import type { Metadata } from 'next'
import { ComingSoonPage } from '@/views/coming-soon-page'
import { buildPageMetadata } from '@/lib/seo'

export const metadata: Metadata = buildPageMetadata({
  title: 'Businesses',
  description: 'Local business listings and promotions are coming soon on Lanka Offers.',
  path: '/businesses',
})

export default function Page() {
  return (
    <ComingSoonPage titleKey="comingSoon.businessesTitle" bodyKey="comingSoon.businessesBody" />
  )
}
