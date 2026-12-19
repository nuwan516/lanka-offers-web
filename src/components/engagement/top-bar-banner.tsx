'use client'

import Link from 'next/link'
import { ExternalLink, X } from 'lucide-react'
import { useEffect, useState } from 'react'

import { fetchBanners } from '@/services/api/engagement'
import { useI18n } from '@/i18n'
import type { PublicBanner } from '@/types'
import { cn } from '@/lib/utils'

const DISMISS_KEY = 'lo.top-bar-banner.dismissed'

/**
 * Slim promotional strip for `placement=top-bar`.
 * Clients previously ignored this placement, so admin “top-bar” banners never appeared.
 */
export function TopBarBanner() {
  const { t } = useI18n()
  const [banner, setBanner] = useState<PublicBanner | null>(null)
  const [hidden, setHidden] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    let dismissedId: string | null = null
    try {
      dismissedId = sessionStorage.getItem(DISMISS_KEY)
    } catch {
      /* private mode */
    }

    fetchBanners('top-bar', controller.signal)
      .then((items) => {
        if (controller.signal.aborted) return
        const first = items.find((b) => b.bannerType !== 'FEATURED_OFFERS') ?? items[0]
        if (!first || first.id === dismissedId) return
        setBanner(first)
        setHidden(false)
      })
      .catch(() => {
        /* cancelled on unmount, or the request failed: nothing to show */
      })

    return () => controller.abort()
  }, [])

  if (hidden || !banner) return null

  const href = banner.ctaUrl?.trim() || ''
  const isExternal = /^https?:\/\//i.test(href)
  const label = banner.ctaText?.trim() || banner.title

  const dismiss = () => {
    try {
      sessionStorage.setItem(DISMISS_KEY, banner.id)
    } catch {
      /* ignore */
    }
    setHidden(true)
  }

  const inner = (
    <>
      <span className="min-w-0 flex-1 truncate font-semibold">
        {banner.title}
        {banner.subtitle ? (
          <span className="ml-2 font-normal text-primary-fill-foreground/85">{banner.subtitle}</span>
        ) : null}
      </span>
      {href ? (
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-accent-foreground">
          {label}
          {isExternal ? <ExternalLink className="size-3" aria-hidden="true" /> : null}
        </span>
      ) : null}
    </>
  )

  return (
    <div
      className={cn(
        'relative z-30 border-b border-primary-fill-hover/40 bg-primary-fill text-primary-fill-foreground',
        'motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-2'
      )}
      role="region"
      aria-label={banner.title}
    >
      <div className="mx-auto flex max-w-[1440px] items-center gap-3 px-4 py-2 text-sm sm:px-6 lg:px-8">
        {href ? (
          isExternal ? (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-w-0 flex-1 items-center gap-3 hover:underline"
            >
              {inner}
            </a>
          ) : (
            <Link href={href.startsWith('/') ? href : '/'} className="flex min-w-0 flex-1 items-center gap-3 hover:underline">
              {inner}
            </Link>
          )
        ) : (
          <div className="flex min-w-0 flex-1 items-center gap-3">{inner}</div>
        )}
        <button
          type="button"
          onClick={dismiss}
          className="inline-flex size-7 shrink-0 items-center justify-center rounded-full text-primary-fill-foreground/80 hover:bg-white/15 hover:text-primary-fill-foreground"
          aria-label={t('common.close')}
        >
          <X className="size-3.5" />
        </button>
      </div>
    </div>
  )
}
