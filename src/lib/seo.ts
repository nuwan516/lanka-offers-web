import type { Metadata } from 'next'
import { absoluteUrl } from '@/lib/site'

export function buildPageMetadata(input: {
  title: string
  description: string
  path: string
  image?: string | null
}): Metadata {
  const url = absoluteUrl(input.path)
  const images = input.image
    ? [{ url: input.image.startsWith('http') ? input.image : absoluteUrl(input.image) }]
    : undefined

  return {
    title: input.title,
    description: input.description,
    alternates: { canonical: url },
    openGraph: {
      title: input.title,
      description: input.description,
      url,
      siteName: 'Lanka Offers',
      type: 'website',
      locale: 'en_LK',
      images,
    },
    twitter: {
      card: images ? 'summary_large_image' : 'summary',
      title: input.title,
      description: input.description,
      images: images?.map((i) => i.url),
    },
  }
}
