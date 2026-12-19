'use client'

import { ImageOff, Percent } from 'lucide-react'
import { useState } from 'react'
import { API_BASE_URL } from '@/services/api/client'
import { resolveImageUrl } from '@/lib/image-url'
import { cn } from '@/lib/utils'

interface OfferImageProps {
  imageUrl?: string | null
  alt: string
  className?: string
  priority?: boolean
}

export function OfferImage({ imageUrl, alt, className, priority = false }: OfferImageProps) {
  const [failed, setFailed] = useState(false)
  const src = failed ? null : resolveImageUrl(imageUrl, API_BASE_URL)

  return (
    <div
      className={cn(
        'relative aspect-[16/10] overflow-hidden bg-gradient-to-br from-primary-soft via-muted to-accent-soft',
        className
      )}
    >
      {src ? (
        // Native image is intentional: approved assets can be served by the separately deployed public API.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          className="h-full w-full object-cover"
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setFailed(true)}
        />
      ) : (
        <div
          role="img"
          aria-label={`${alt} image unavailable`}
          className="flex h-full flex-col items-center justify-center gap-2 text-primary/50"
        >
          <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-card/70 shadow-sm backdrop-blur-sm">
            <Percent className="size-6" aria-hidden="true" />
          </span>
          <ImageOff className="size-4 opacity-50" aria-hidden="true" />
        </div>
      )}
    </div>
  )
}
