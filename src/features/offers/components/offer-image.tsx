'use client'

import { Percent } from 'lucide-react'
import { useState } from 'react'
import { API_BASE_URL } from '@/services/api/client'
import { resolveImageUrl } from '@/lib/image-url'
import { cn } from '@/lib/utils'

interface OfferImageProps {
  imageUrl?: string | null
  alt: string
  className?: string
  priority?: boolean
  /** Merchant/bank name used for the branded monogram when no image exists. */
  label?: string
}

export function OfferImage({ imageUrl, alt, className, priority = false, label }: OfferImageProps) {
  const [failed, setFailed] = useState(false)
  const src = failed ? null : resolveImageUrl(imageUrl, API_BASE_URL)

  const initial = (label || '').trim().charAt(0).toUpperCase()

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
          className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden text-primary/60"
        >
          {/* Oversized soft monogram behind the icon: a branded, calm placeholder
              instead of a bare "no image" glyph. */}
          {initial ? (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-4 -right-3 font-display text-[7rem] leading-none font-black text-primary/10 select-none"
            >
              {initial}
            </span>
          ) : null}
          <span
            aria-hidden="true"
            className="relative inline-flex size-12 items-center justify-center rounded-2xl border border-border/50 bg-card/80 shadow-sm backdrop-blur-sm"
          >
            <Percent className="size-5 text-primary/70" />
          </span>
        </div>
      )}
    </div>
  )
}
