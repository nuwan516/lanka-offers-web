'use client'

import { useState } from 'react'
import { API_BASE_URL } from '@/services/api/client'
import { resolveImageUrl } from '@/lib/image-url'
import { cn } from '@/lib/utils'

interface OfferImageProps {
  imageUrl?: string | null
  alt: string
  /** Shop name, shown in place of a missing picture. */
  name?: string
  className?: string
  priority?: boolean
}

export function OfferImage({ imageUrl, alt, name, className, priority = false }: OfferImageProps) {
  const [failed, setFailed] = useState(false)
  // How the picture fits its frame, known once it has loaded.
  const [fit, setFit] = useState<'contain' | 'cover' | null>(null)
  const src = failed ? null : resolveImageUrl(imageUrl, API_BASE_URL)

  // Many banks send a shop logo, not a photo. Cropping a wide or tall logo cuts
  // its name off, so any image far from the frame's shape is shown whole.
  const measure = (img: HTMLImageElement) => {
    if (!img.naturalWidth || !img.clientHeight) return
    const ratio = img.naturalWidth / img.naturalHeight / (img.clientWidth / img.clientHeight)
    setFit(ratio < 0.8 || ratio > 1.25 ? 'contain' : 'cover')
  }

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
          className={cn(
            'absolute inset-0 h-full w-full transition-opacity duration-300',
            fit === 'cover' ? 'object-cover' : 'object-contain p-2 sm:p-3',
            fit ? 'opacity-100' : 'opacity-0'
          )}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={(e) => measure(e.currentTarget)}
          onError={() => setFailed(true)}
        />
      ) : (
        <div
          role="img"
          aria-label={`${alt} image unavailable`}
          className="flex h-full items-center justify-center p-3 text-center font-display text-base leading-tight font-bold text-balance text-muted-foreground"
        >
          <span className="line-clamp-3 min-w-0 break-words">{name}</span>
        </div>
      )}
    </div>
  )
}
