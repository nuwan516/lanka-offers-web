import type { Metadata } from 'next'
import { PrivacyPage } from '@/views/privacy-page'
import { buildPageMetadata } from '@/lib/seo'

export const metadata: Metadata = buildPageMetadata({
  title: 'Privacy',
  description:
    'How Lanka Offers handles privacy: no consumer accounts, preferences stay on your device, and we do not build personal profiles.',
  path: '/privacy',
})

export default function Page() {
  return <PrivacyPage />
}
