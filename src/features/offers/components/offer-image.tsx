'use client'

import { ImageOff } from 'lucide-react'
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
  const [contain, setContain] = useState(false)
  const src = failed ? null : resolveImageUrl(imageUrl, API_BASE_URL)

  return (
    <div
      className={cn(
        'relative aspect-[16/10] overflow-hidden',
        src ? 'bg-white' : 'bg-muted',
        className
      )}
    >
      {src ? (
        // Native image is intentional: approved assets can be served by the separately deployed public API.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          className={cn('absolute inset-0 h-full w-full', contain ? 'object-contain p-3' : 'object-cover')}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          // Many banks send a shop logo, not a photo. Cropping a wide or tall logo cuts
          // its name off, so any image far from the frame's shape is shown whole.
          onLoad={({ currentTarget: img }) => {
            const frame = img.clientWidth / img.clientHeight
            const ratio = img.naturalWidth / img.naturalHeight / frame
            setContain(ratio < 0.8 || ratio > 1.25)
          }}
          onError={() => setFailed(true)}
        />
      ) : (
        <div
          role="img"
          aria-label={`${alt} image unavailable`}
          className="flex h-full items-center justify-center text-muted-foreground/60"
        >
          <ImageOff className="size-7" aria-hidden="true" />
        </div>
      )}
    </div>
  )
}
