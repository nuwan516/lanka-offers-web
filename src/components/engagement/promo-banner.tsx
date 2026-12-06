'use client'

import Link from 'next/link'
import { ArrowRight, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'

import { Button } from '@/components/ui/button'
import { fetchBanners, fetchSiteEffects } from '@/services/api/engagement'
import { resolveImageUrl } from '@/lib/image-url'
import { API_BASE_URL } from '@/services/api/client'
import { useI18n } from '@/i18n'
import { cn } from '@/lib/utils'
import type { BannerPlacement, PublicBanner, PublicSiteEffect } from '@/types'

interface PromoBannerProps {
  placement?: BannerPlacement
  className?: string
  /** When the API has no active banner, show a branded festive fallback. */
  showFallback?: boolean
}

/**
 * Seasonal / campaign hero. Keep the first viewport lean: brand energy,
 * one headline, one supporting line, one CTA, one visual.
 */
export function PromoBanner({
  placement = 'homepage-hero',
  className,
  showFallback = true,
}: PromoBannerProps) {
  const { t } = useI18n()
  const [banner, setBanner] = useState<PublicBanner | null | undefined>(undefined)
  const [siteEffect, setSiteEffect] = useState<PublicSiteEffect | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    fetchBanners(placement, controller.signal).then((items) => {
      if (!controller.signal.aborted) setBanner(items[0] ?? null)
    })
    fetchSiteEffects(controller.signal).then((effect) => {
      if (!controller.signal.aborted) setSiteEffect(effect)
    })
    return () => controller.abort()
  }, [placement])

  /** Hardcoded Christmas ornaments only when admin snow effect is live — avoid fighting SeasonalOverlay. */
  const showFestiveMotifs = siteEffect?.show === true && siteEffect.effectType === 'snow'

  if (banner === undefined) {
    return (
      <div
        className={cn('h-56 animate-pulse rounded-[1.75rem] bg-primary/15 sm:h-64', className)}
        aria-hidden="true"
      />
    )
  }

  if (!banner && !showFallback) return null

  const title = banner?.title || t('home.hero.title')
  const subtitle = banner?.subtitle || t('home.hero.subtitle')
  const ctaText = banner?.ctaText || t('home.hero.cta')
  const ctaHref = banner?.ctaUrl || '/explore'
  const badgeText = banner?.badgeText || t('home.hero.badge')
  const imageSrc = resolveImageUrl(banner?.imageUrl, API_BASE_URL)
  const external = Boolean(banner?.ctaUrl && /^https?:\/\//i.test(banner.ctaUrl))

  return (
    <section
      aria-label={title}
      className={cn(
        'relative overflow-hidden rounded-[1.75rem] shadow-elevated motion-safe:animate-in motion-safe:fade-in motion-safe:duration-700',
        className
      )}
    >
      <div className="relative min-h-[16rem] bg-gradient-to-br from-[#8f0a22] via-primary to-[#e85d04] text-primary-foreground sm:min-h-[18rem]">
        <BannerAtmosphere festive={showFestiveMotifs} />

        <div className="relative z-10 grid gap-8 p-6 sm:grid-cols-[1.2fr_auto] sm:items-center sm:gap-10 sm:p-9 lg:p-11">
          <div className="space-y-5">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/15 px-3 py-1 text-[11px] font-semibold tracking-[0.16em] text-white/90 uppercase backdrop-blur-sm">
              <Sparkles className="size-3.5 text-accent" aria-hidden="true" />
              {t('home.hero.eyebrow')}
            </p>

            <div className="space-y-3">
              <h2 className="font-display max-w-xl text-3xl font-extrabold tracking-tight text-balance text-white sm:text-4xl lg:text-5xl">
                {title}
              </h2>
              {subtitle ? (
                <p className="max-w-lg text-base leading-relaxed text-white/90 sm:text-lg">{subtitle}</p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {external ? (
                <Button asChild size="lg" variant="accent" className="rounded-full px-7 font-bold">
                  <a href={ctaHref} target="_blank" rel="noopener noreferrer">
                    {ctaText}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </a>
                </Button>
              ) : (
                <Button asChild size="lg" variant="accent" className="rounded-full px-7 font-bold">
                  <Link href={ctaHref}>
                    {ctaText}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
              )}
              <p className="text-xs text-white/75 sm:text-sm">{t('home.hero.ctaHint')}</p>
            </div>
          </div>

          <div className="relative mx-auto flex w-full max-w-[12rem] flex-col items-center justify-center sm:mx-0 sm:max-w-[14rem]">
            {imageSrc ? (
              <div className="overflow-hidden rounded-2xl border border-white/20 shadow-elevated">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageSrc}
                  alt=""
                  className="aspect-square w-full object-cover"
                  loading="lazy"
                  decoding="async"
                />
              </div>
            ) : (
              <div className="relative flex size-36 flex-col items-center justify-center rounded-full bg-accent text-center shadow-elevated ring-4 ring-white/30 motion-safe:animate-in motion-safe:zoom-in-95 motion-safe:duration-700 sm:size-44">
                <span className="px-3 font-display text-lg leading-tight font-black tracking-tight text-accent-foreground uppercase sm:text-xl">
                  {badgeText}
                </span>
                <span
                  aria-hidden="true"
                  className="absolute -top-1 -right-1 size-4 rounded-full bg-white/90 shadow"
                />
              </div>
            )}
            {!imageSrc && (
              <p className="mt-3 text-center text-xs font-medium text-white/80">{t('home.hero.limited')}</p>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

function BannerAtmosphere({ festive }: { festive: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="absolute -top-20 -right-12 size-64 rounded-full bg-accent/25 blur-3xl" />
      <div className="absolute -bottom-24 -left-14 size-72 rounded-full bg-rose-950/45 blur-3xl" />
      {festive ? (
        <>
          <div className="absolute top-8 right-[16%] size-2 rounded-full bg-accent/90" />
          <div className="absolute top-20 right-[30%] size-1.5 rounded-full bg-white/75" />
          <div className="absolute right-[10%] bottom-20 size-2.5 rounded-full bg-accent/70" />
          <div className="absolute top-8 left-[38%] h-9 w-5 rounded-t-full bg-red-950/45 shadow-inner" />
          <div className="absolute top-6 left-[44%] h-11 w-6 rounded-t-full bg-red-900/35 shadow-inner" />
          <svg
            className="absolute right-5 bottom-12 w-28 opacity-45 sm:w-40"
            viewBox="0 0 120 80"
            fill="none"
          >
            <ellipse cx="60" cy="68" rx="28" ry="8" fill="#F5C518" opacity="0.35" />
            <path
              d="M60 18c8 10 14 22 14 34 0 10-6 16-14 16s-14-6-14-16c0-12 6-24 14-34Z"
              fill="#F5C518"
              opacity="0.55"
            />
            <circle cx="60" cy="14" r="5" fill="#FDE68A" />
          </svg>
        </>
      ) : null}
    </div>
  )
}
