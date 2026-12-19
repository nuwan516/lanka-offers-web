import type { Metadata } from 'next'
import { AboutPage } from '@/views/about-page'
import { buildPageMetadata } from '@/lib/seo'

export const metadata: Metadata = buildPageMetadata({
  title: 'About Us',
  description:
    'Lanka Offers brings active credit and debit card offers from Sri Lankan banks into one place, with honest discounts, verified locations and links to the official bank source.',
  path: '/about',
})

export default function Page() {
  return <AboutPage />
}
