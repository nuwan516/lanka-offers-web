'use client'

import Link from 'next/link'
import { ArrowRight, BadgeCheck, MapPinned, Sparkles, Tag } from 'lucide-react'
import { useEffect, useState } from 'react'

import { Button } from '@/components/ui/button'
import { fetchBanners } from '@/services/api/engagement'
import { resolveImageUrl } from '@/lib/image-url'
import { API_BASE_URL } from '@/services/api/client'
import { useI18n } from '@/i18n'
import { cn } from '@/lib/utils'
import type { BannerPlacement, PublicBanner } from '@/types'

interface PromoBannerProps {
  placement?: BannerPlacement
  className?: string
  /** When the API has no active banner, show a branded festive fallback. */
  showFallback?: boolean
}

/**
 * Seasonal / campaign banner driven by GET /api/banners/active.
 * Visual shell matches the festive red→gold hero; content swaps without code changes.
 */
export function PromoBanner({
  placement = 'homepage-hero',
  className,
  showFallback = true,
}: PromoBannerProps) {
  const { t } = useI18n()
  const [banner, setBanner] = useState<PublicBanner | null | undefined>(undefined)

  useEffect(() => {
    const controller = new AbortController()
    fetchBanners(placement, controller.signal).then((items) => {
      if (!controller.signal.aborted) setBanner(items[0] ?? null)
    })
    return () => controller.abort()
  }, [placement])

  if (banner === undefined) {
    return (
      <div
        className={cn('h-48 animate-pulse rounded-2xl bg-primary/15 sm:h-56', className)}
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
    <section aria-label={title} className={cn('overflow-hidden rounded-2xl shadow-card', className)}>
      <div className="relative overflow-hidden bg-gradient-to-br from-[#9f1239] via-primary to-[#ea580c] text-primary-foreground">
        <FestiveMotifs />

        <div className="relative z-10 grid gap-6 p-5 sm:grid-cols-[1.35fr_auto] sm:items-center sm:gap-8 sm:p-8 lg:p-10">
          <div className="space-y-4">
            <p className="flex items-center gap-3 text-[11px] font-semibold tracking-[0.18em] text-white/90 uppercase">
              <span className="h-px w-6 bg-accent/80" aria-hidden="true" />
              <Sparkles className="size-3.5 text-accent" aria-hidden="true" />
              {t('home.hero.eyebrow')}
              <span className="h-px w-6 bg-accent/80" aria-hidden="true" />
            </p>

            <h2 className="max-w-xl text-3xl font-extrabold tracking-tight text-balance text-white sm:text-4xl lg:text-5xl">
              {title}
            </h2>

            {subtitle && (
              <p className="inline-flex max-w-xl rounded-md bg-primary-strong/55 px-3 py-1.5 text-xs font-semibold tracking-wide text-white uppercase shadow-sm sm:text-sm">
                {subtitle}
              </p>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              {(
                [
                  { icon: Tag, label: t('home.hero.chip.deals') },
                  { icon: BadgeCheck, label: t('home.hero.chip.trusted') },
                  { icon: MapPinned, label: t('home.hero.chip.islandwide') },
                ] as const
              ).map(({ icon: Icon, label }) => (
                <span
                  key={label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/20 px-3 py-1.5 text-xs text-white/95 backdrop-blur-sm"
                >
                  <Icon className="size-3.5 text-accent" aria-hidden="true" />
                  {label}
                </span>
              ))}
            </div>

            <div className="pt-2">
              {external ? (
                <Button
                  asChild
                  size="lg"
                  className="rounded-full bg-accent px-6 font-bold text-accent-foreground shadow-lg hover:bg-accent/90"
                >
                  <a href={ctaHref} target="_blank" rel="noopener noreferrer">
                    {ctaText}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </a>
                </Button>
              ) : (
                <Button
                  asChild
                  size="lg"
                  className="rounded-full bg-accent px-6 font-bold text-accent-foreground shadow-lg hover:bg-accent/90"
                >
                  <Link href={ctaHref}>
                    {ctaText}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
              )}
              <p className="mt-2 text-xs text-white/75">{t('home.hero.ctaHint')}</p>
            </div>
          </div>

          <div className="relative mx-auto flex w-full max-w-[11rem] flex-col items-center justify-center sm:mx-0 sm:max-w-[13rem]">
            {imageSrc ? (
              <div className="overflow-hidden rounded-2xl border border-white/20 shadow-lg">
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
              <div className="flex size-36 flex-col items-center justify-center rounded-full bg-accent text-center shadow-[0_12px_40px_rgb(0_0_0/25%)] ring-4 ring-white/25 sm:size-44">
                <span className="px-3 text-lg leading-tight font-black tracking-tight text-primary-strong uppercase sm:text-xl">
                  {badgeText}
                </span>
              </div>
            )}
            {!imageSrc && (
              <p className="mt-3 text-center text-xs font-medium text-white/80">{t('home.hero.limited')}</p>
            )}
          </div>
        </div>

        <div className="relative z-10 grid gap-3 border-t border-white/10 bg-primary-strong/55 px-5 py-3 text-xs text-white/95 sm:grid-cols-3 sm:px-8">
          {(
            [
              { title: t('home.trust.local.title'), body: t('home.trust.local.body') },
              { title: t('home.trust.prices.title'), body: t('home.trust.prices.body') },
              { title: t('home.trust.limited.title'), body: t('home.trust.limited.body') },
            ] as const
          ).map((item) => (
            <div key={item.title} className="flex items-start gap-2">
              <span className="mt-0.5 size-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
              <p>
                <span className="font-semibold tracking-wide uppercase">{item.title}</span>
                <span className="text-white/75"> — {item.body}</span>
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function FestiveMotifs() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="absolute -top-16 -right-10 size-56 rounded-full bg-accent/20 blur-3xl" />
      <div className="absolute -bottom-20 -left-10 size-64 rounded-full bg-rose-950/40 blur-3xl" />
      <div className="absolute top-6 right-[18%] size-2 rounded-full bg-accent/80" />
      <div className="absolute top-16 right-[28%] size-1.5 rounded-full bg-white/70" />
      <div className="absolute right-[12%] bottom-24 size-2.5 rounded-full bg-accent/70" />
      <div className="absolute top-10 left-[42%] h-8 w-5 rounded-t-full bg-red-800/50 shadow-inner" />
      <div className="absolute top-8 left-[48%] h-10 w-6 rounded-t-full bg-red-900/40 shadow-inner" />
      <svg
        className="absolute right-6 bottom-16 w-28 opacity-40 sm:w-36"
        viewBox="0 0 120 80"
        fill="none"
      >
        <ellipse cx="60" cy="68" rx="28" ry="8" fill="#FBBF24" opacity="0.35" />
        <path d="M60 18c8 10 14 22 14 34 0 10-6 16-14 16s-14-6-14-16c0-12 6-24 14-34Z" fill="#FBBF24" opacity="0.55" />
        <circle cx="60" cy="14" r="5" fill="#FDE68A" />
      </svg>
    </div>
  )
}
