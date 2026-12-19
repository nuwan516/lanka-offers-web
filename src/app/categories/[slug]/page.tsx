import type { Metadata } from 'next'
import { CategoryLandingPage } from '@/views/category-landing-page'
import { buildPageMetadata } from '@/lib/seo'
import { slugify } from '@/lib/slugs'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const label = decodeURIComponent(slug).replace(/-/g, ' ')
  const titleLabel = label.replace(/\b\w/g, (c) => c.toUpperCase())
  return buildPageMetadata({
    title: `${titleLabel} offers`,
    description: `Browse current Sri Lankan bank card offers in ${titleLabel} on Lanka Offers.`,
    path: `/categories/${slugify(slug)}`,
  })
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  return <CategoryLandingPage slug={slug} />
}
