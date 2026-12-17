import type { Metadata } from 'next'
import { AboutPage } from '@/views/about-page'
import { buildPageMetadata } from '@/lib/seo'

export const metadata: Metadata = buildPageMetadata({
  title: 'About Us',
  description:
    'Learn how Lanka Offers brings verified Sri Lankan credit and debit card offers together in one fast, privacy-first platform.',
  path: '/about',
})

export default function Page() {
  return <AboutPage />
}
