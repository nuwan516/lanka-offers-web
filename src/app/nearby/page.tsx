import { NearbyPage } from '@/views/nearby-page'
import { buildPageMetadata } from '@/lib/seo'

export const metadata = buildPageMetadata({
  title: 'Bank card offers near you',
  description: 'Find the nearest shops, restaurants and hotels in Sri Lanka with a bank card offer, with distance, map and directions.',
  path: '/nearby',
})

export default function Page() {
  return <NearbyPage />
}
