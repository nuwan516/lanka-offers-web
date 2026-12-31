'use client'

import Link from 'next/link'
import { ArrowRight, X } from 'lucide-react'
import { useEffect, useState } from 'react'

import { fetchBanners } from '@/services/api/engagement'
import { useI18n } from '@/i18n'
import type { PublicBanner } from '@/types'

const DISMISS_KEY = 'lo.top-bar-banner.dismissed'
const ROTATE_MS = 7000

/** One-line announcements for `placement=top-bar`. Several take turns, unless reduced motion is on. */
export function TopBarBanner() {
  const { t } = useI18n()
  const [banners, setBanners] = useState<PublicBanner[]>([])
  const [index, setIndex] = useState(0)
  const [held, setHeld] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    let dismissed: string[] = []
    try {
      dismissed = sessionStorage.getItem(DISMISS_KEY)?.split(',') ?? []
    } catch {
      /* private mode */
    }

    fetchBanners('top-bar', controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) setBanners(items.filter((b) => b.title && !dismissed.includes(b.id)))
      })
      .catch(() => {
        /* cancelled on unmount, or the request failed: nothing to show */
      })

    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (held || banners.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(() => setIndex((i) => i + 1), ROTATE_MS)
    return () => window.clearInterval(timer)
  }, [held, banners.length])

  if (banners.length === 0) return null

  const banner = banners[index % banners.length]
  const href = banner.ctaUrl?.trim() || ''

  const dismiss = () => {
    try {
      sessionStorage.setItem(DISMISS_KEY, banners.map((b) => b.id).join(','))
    } catch {
      /* ignore */
    }
    setBanners([])
  }

  const inner = (
    <>
      {banner.badgeText ? (
        <span className="hero-ticket shrink-0 bg-accent px-4 py-1 text-xs font-bold text-accent-foreground">
          {banner.badgeText}
        </span>
      ) : null}
      <span className="line-clamp-2 min-w-0 sm:line-clamp-1">
        <strong className="font-semibold">{banner.title}</strong>
        {banner.subtitle ? <span className="ml-2 opacity-85">{banner.subtitle}</span> : null}
      </span>
      {href ? (
        <span className="inline-flex shrink-0 items-center gap-1 font-semibold underline-offset-4 group-hover:underline">
          <span className="hidden sm:inline">{banner.ctaText?.trim() || t('home.hero.more')}</span>
          <ArrowRight
            className="size-4 transition-transform duration-200 group-hover:translate-x-1"
            aria-hidden="true"
          />
        </span>
      ) : null}
    </>
  )
  const rowClass = 'group fade-in flex min-h-11 min-w-0 flex-1 items-center gap-3 py-2 sm:justify-center'

  return (
    <div
      className="relative z-30 bg-primary-fill-hover text-primary-fill-foreground dark:bg-[#5c0a19]"
      style={{ background: banner.backgroundColor || undefined, color: banner.textColor || undefined }}
      role="region"
      aria-label={banner.title}
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <div className="container-page flex items-center gap-2 text-sm">
        {!href ? (
          <div key={banner.id} className={rowClass}>
            {inner}
          </div>
        ) : /^https?:\/\//i.test(href) ? (
          <a key={banner.id} href={href} target="_blank" rel="noopener noreferrer" className={rowClass}>
            {inner}
          </a>
        ) : (
          <Link key={banner.id} href={href.startsWith('/') ? href : '/'} className={rowClass}>
            {inner}
          </Link>
        )}
        <button
          type="button"
          onClick={dismiss}
          className="-mr-2 inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md opacity-80 transition hover:bg-white/15 hover:opacity-100"
          aria-label={t('common.close')}
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
