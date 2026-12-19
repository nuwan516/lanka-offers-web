import type { Metadata } from 'next'
import { PreferencesPage } from '@/views/preferences-page'
import { buildPageMetadata } from '@/lib/seo'

export const metadata: Metadata = buildPageMetadata({
  title: 'Card preferences',
  description: 'Save bank and card preferences on this device only. Lanka Offers has no consumer accounts.',
  path: '/preferences',
})

export default function Page() {
  return <PreferencesPage />
}
