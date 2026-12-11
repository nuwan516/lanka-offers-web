'use client'

import Link from 'next/link'
import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { DiscountLabel } from '@/components/shared/discount-badge'
import { fetchBanners, fetchSiteEffects } from '@/services/api/engagement'
import { resolveImageUrl } from '@/lib/image-url'
import { getMerchantName } from '@/lib/offers'
import { API_BASE_URL } from '@/services/api/client'
import { useI18n } from '@/i18n'
import { cn } from '@/lib/utils'
import type {
  BannerFeaturedOffer,
  BannerPlacement,
  PublicBanner,
  PublicSiteEffect,
} from '@/types'

const MAX_SLIDES = 6
const AUTO_MS = 5500

type PromoSlide = {
  kind: 'promotional'
  key: string
  banner: PublicBanner
}

type FeaturedSlide = {
  kind: 'featured_offer'
  key: string
  banner: PublicBanner
  offer: BannerFeaturedOffer
}

type HeroSlide = PromoSlide | FeaturedSlide

interface HeroCarouselProps {
  placement?: BannerPlacement
  className?: string
  showFallback?: boolean
  /** Render edge-to-edge full-width hero banner with inner max-w-[1440px] container. */
  fullBleed?: boolean
  /** Optional interactive slot rendered inside the lower band of the hero (e.g. search + category badges). */
  footerSlot?: React.ReactNode
}

/** Expand admin banners into carousel slides (promo = 1, featured = N offers, mixed = promo first then N offers). */
export function buildHeroSlides(banners: PublicBanner[], max = MAX_SLIDES): HeroSlide[] {
  const slides: HeroSlide[] = []
  for (const banner of banners) {
    if (slides.length >= max) break
    const type = banner.bannerType ?? 'PROMOTIONAL'
    if (type === 'MIXED') {
      slides.push({ kind: 'promotional', key: `${banner.id}:promo`, banner })
      for (const offer of banner.offers ?? []) {
        if (slides.length >= max) break
        slides.push({
          kind: 'featured_offer',
          key: `${banner.id}:${offer.id}`,
          banner,
          offer,
        })
      }
    } else if (type === 'FEATURED_OFFERS') {
      for (const offer of banner.offers ?? []) {
        if (slides.length >= max) break
        slides.push({
          kind: 'featured_offer',
          key: `${banner.id}:${offer.id}`,
          banner,
          offer,
        })
      }
    } else {
      slides.push({ kind: 'promotional', key: banner.id, banner })
    }
  }
  return slides
}

/**
 * Admin-driven homepage hero carousel: promotional campaigns + featured offers.
 * Caps at 6 slides; auto-plays with pause-on-hover and manual controls.
 */
export function HeroCarousel({
  placement = 'homepage-hero',
  className,
  showFallback = true,
  fullBleed = false,
  footerSlot,
}: HeroCarouselProps) {
  const { t } = useI18n()
  const [banners, setBanners] = useState<PublicBanner[] | undefined>(undefined)
  const [siteEffect, setSiteEffect] = useState<PublicSiteEffect | null>(null)
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    fetchBanners(placement, controller.signal).then((items) => {
      if (!controller.signal.aborted) setBanners(items)
    })
    fetchSiteEffects(controller.signal).then((effect) => {
      if (!controller.signal.aborted) setSiteEffect(effect)
    })
    return () => controller.abort()
  }, [placement])

  const slides = useMemo(() => buildHeroSlides(banners ?? []), [banners])
  const showFestiveMotifs = siteEffect?.show === true && siteEffect.effectType === 'snow'

  useEffect(() => {
    setIndex(0)
  }, [slides.length])

  const go = useCallback(
    (dir: -1 | 1) => {
      if (slides.length <= 1) return
      setIndex((i) => (i + dir + slides.length) % slides.length)
    },
    [slides.length]
  )

  useEffect(() => {
    if (paused || slides.length <= 1) return
    const id = window.setInterval(() => go(1), AUTO_MS)
    return () => window.clearInterval(id)
  }, [paused, slides.length, go, index])

  if (banners === undefined) {
    return (
      <div
        className={cn(
          'animate-pulse bg-gradient-to-r from-[#c8102e]/85 via-[#ea580c]/85 to-[#f59e0b]/85',
          fullBleed
            ? 'min-h-[24rem] w-full rounded-b-[1.75rem] sm:min-h-[27rem] sm:rounded-b-[2.5rem]'
            : 'h-56 rounded-[1.75rem] sm:h-64',
          className
        )}
        aria-hidden="true"
      />
    )
  }

  if (slides.length === 0 && !showFallback) return null

  const active = slides[index]
  const hasPromoImage =
    active?.kind === 'promotional' &&
    Boolean(resolveImageUrl(active.banner.imageUrl, API_BASE_URL))
  const title =
    active?.kind === 'featured_offer'
      ? active.offer.merchant_name || active.offer.title
      : active?.banner.title || t('home.hero.title')

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t('home.hero.title')}
      className={cn(
        'relative overflow-hidden shadow-elevated motion-safe:animate-in motion-safe:fade-in motion-safe:duration-700',
        fullBleed ? 'w-full rounded-b-[1.75rem] sm:rounded-b-[2.5rem]' : 'rounded-[1.75rem]',
        className
      )}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false)
      }}
    >
      <div
        className={cn(
          'relative bg-gradient-to-r from-[#c8102e] via-[#ea580c] to-[#f59e0b] text-primary-foreground',
          fullBleed ? 'min-h-[22rem] sm:min-h-[26rem]' : 'min-h-[16rem] sm:min-h-[18rem]'
        )}
        style={
          active?.banner.backgroundColor || active?.banner.textColor
            ? {
                ...(active.banner.backgroundColor
                  ? { background: active.banner.backgroundColor }
                  : {}),
                ...(active.banner.textColor ? { color: active.banner.textColor } : {}),
              }
            : undefined
        }
      >
        <BannerAtmosphere festive={showFestiveMotifs} showIslandArt={fullBleed && !hasPromoImage} />

        {active?.kind === 'featured_offer' ? (
          <FeaturedOfferSlide slide={active} fullBleed={fullBleed} hasFooterSlot={Boolean(footerSlot)} />
        ) : (
          <PromotionalSlide
            banner={active?.banner}
            fullBleed={fullBleed}
            hasFooterSlot={Boolean(footerSlot)}
            fallbackTitle={t('home.hero.title')}
            fallbackSubtitle={t('home.hero.subtitle')}
            fallbackCta={t('home.hero.cta')}
            fallbackBadge={t('home.hero.badge')}
            eyebrow={t('home.hero.eyebrow')}
            ctaHint={t('home.hero.ctaHint')}
            limited={t('home.hero.limited')}
          />
        )}

        {footerSlot ? (
          <div className="relative z-20 mx-auto max-w-[1440px] px-4 pb-8 sm:px-6 sm:pb-10 lg:px-8">
            {footerSlot}
          </div>
        ) : null}

        {slides.length > 1 ? (
          <>
            <div className="pointer-events-none absolute inset-x-0 top-1/2 z-20 hidden -translate-y-1/2 justify-between px-3 sm:flex lg:px-5">
              <button
                type="button"
                onClick={() => go(-1)}
                className="pointer-events-auto rounded-full bg-black/25 p-2.5 text-white backdrop-blur-sm transition hover:bg-black/45"
                aria-label="Previous slide"
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => go(1)}
                className="pointer-events-auto rounded-full bg-black/25 p-2.5 text-white backdrop-blur-sm transition hover:bg-black/45"
                aria-label="Next slide"
              >
                <ArrowRight className="size-4" aria-hidden="true" />
              </button>
            </div>
            <div
              className={cn(
                'relative z-20 flex items-center justify-center gap-2 pb-4',
                !footerSlot && 'absolute right-0 bottom-0 left-0'
              )}
              role="tablist"
              aria-label="Hero slides"
            >
              <button
                type="button"
                onClick={() => go(-1)}
                className="rounded-full bg-black/25 p-1.5 text-white backdrop-blur-sm transition hover:bg-black/40 sm:hidden"
                aria-label="Previous slide"
              >
                <ArrowLeft className="size-3.5" aria-hidden="true" />
              </button>
              <div className="flex items-center gap-1.5">
                {slides.map((slide, i) => (
                  <button
                    key={slide.key}
                    type="button"
                    role="tab"
                    aria-selected={i === index}
                    aria-label={`Slide ${i + 1}`}
                    onClick={() => setIndex(i)}
                    className={cn(
                      'h-1.5 rounded-full transition-all',
                      i === index ? 'w-6 bg-white' : 'w-1.5 bg-white/45 hover:bg-white/75'
                    )}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => go(1)}
                className="rounded-full bg-black/25 p-1.5 text-white backdrop-blur-sm transition hover:bg-black/40 sm:hidden"
                aria-label="Next slide"
              >
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          </>
        ) : null}
      </div>
      <span className="sr-only" aria-live="polite">
        {title}
      </span>
    </section>
  )
}

function PromotionalSlide({
  banner,
  fullBleed,
  hasFooterSlot,
  fallbackTitle,
  fallbackSubtitle,
  fallbackCta,
  fallbackBadge,
  eyebrow,
  ctaHint,
  limited,
}: {
  banner?: PublicBanner
  fullBleed: boolean
  hasFooterSlot: boolean
  fallbackTitle: string
  fallbackSubtitle: string
  fallbackCta: string
  fallbackBadge: string
  eyebrow: string
  ctaHint: string
  limited: string
}) {
  const title = banner?.title || fallbackTitle
  const subtitle = banner?.subtitle || fallbackSubtitle
  const ctaText = banner?.ctaText || fallbackCta
  const ctaHref = banner?.ctaUrl || '/explore'
  const badgeText = banner?.badgeText || fallbackBadge
  const imageSrc = resolveImageUrl(banner?.imageUrl, API_BASE_URL)
  const external = Boolean(banner?.ctaUrl && /^https?:\/\//i.test(banner.ctaUrl))

  return (
    <div className={cn('relative', !fullBleed && 'min-h-[16rem] sm:min-h-[18rem]')}>
      {imageSrc ? (
        <>
          {/* Full-bleed promotional hero image with dark gradient scrim for readable copy */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageSrc}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
            loading="eager"
            decoding="async"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/55 to-black/25"
          />
        </>
      ) : null}

      <div
        className={cn(
          'relative z-10 grid gap-6 sm:items-center sm:gap-10',
          fullBleed
            ? cn(
                'mx-auto max-w-[1440px] px-4 pt-8 sm:px-6 sm:pt-11 lg:px-8 lg:pt-12',
                hasFooterSlot ? 'pb-6 sm:pb-7' : 'pb-12 sm:pb-14',
                imageSrc ? 'sm:grid-cols-1' : 'lg:grid-cols-[1.35fr_auto]'
              )
            : cn(
                'p-6 sm:p-9 lg:p-11',
                imageSrc ? 'sm:grid-cols-1' : 'sm:grid-cols-[1.2fr_auto]'
              )
        )}
      >
        <div className="space-y-4 sm:space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/20 px-3 py-1 text-[11px] font-semibold tracking-[0.14em] text-white/95 uppercase backdrop-blur-sm">
              <Sparkles className="size-3.5 text-accent" aria-hidden="true" />
              {eyebrow}
            </p>
            {banner?.badgeText ? (
              <span className="inline-flex items-center rounded-full bg-accent px-3 py-1 text-[11px] font-extrabold tracking-wide text-accent-foreground uppercase shadow-sm">
                {banner.badgeText}
              </span>
            ) : null}
          </div>

          <div className="space-y-2.5 sm:space-y-3">
            <h2 className="font-display max-w-2xl text-3xl leading-[1.1] font-extrabold tracking-tight text-balance text-white sm:text-4xl lg:text-5xl">
              {title}
            </h2>
            {subtitle ? (
              <p className="max-w-xl text-sm leading-relaxed text-white/90 sm:text-base lg:text-lg">
                {subtitle}
              </p>
            ) : null}
          </div>

          {!hasFooterSlot || banner?.ctaUrl ? (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {external ? (
                <Button asChild size="lg" variant="accent" className="rounded-full px-7 font-bold shadow-md">
                  <a href={ctaHref} target="_blank" rel="noopener noreferrer">
                    {ctaText}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </a>
                </Button>
              ) : (
                <Button asChild size="lg" variant="accent" className="rounded-full px-7 font-bold shadow-md">
                  <Link href={ctaHref}>
                    {ctaText}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
              )}
              <p className="text-xs text-white/80 sm:text-sm">{ctaHint}</p>
            </div>
          ) : null}
        </div>

        {!imageSrc && !fullBleed ? (
          <div className="relative mx-auto flex w-full max-w-[12rem] flex-col items-center justify-center sm:mx-0 sm:max-w-[14rem]">
            <div className="relative flex size-36 flex-col items-center justify-center rounded-full bg-accent text-center shadow-elevated ring-4 ring-white/30 motion-safe:animate-in motion-safe:zoom-in-95 motion-safe:duration-700 sm:size-44">
              <span className="px-3 font-display text-lg leading-tight font-black tracking-tight text-accent-foreground uppercase sm:text-xl">
                {badgeText}
              </span>
              <span
                aria-hidden="true"
                className="absolute -top-1 -right-1 size-4 rounded-full bg-white/90 shadow"
              />
            </div>
            <p className="mt-3 text-center text-xs font-medium text-white/80">{limited}</p>
          </div>
        ) : null}
      </div>
    </div>
  )
}

function FeaturedOfferSlide({
  slide,
  fullBleed,
  hasFooterSlot,
}: {
  slide: FeaturedSlide
  fullBleed: boolean
  hasFooterSlot: boolean
}) {
  const { t } = useI18n()
  const offer = slide.offer
  const title = (offer.title || '').trim() || t('home.hero.title')
  const asOffer = {
    id: offer.id,
    title,
    bank: offer.bank || 'BANK',
    merchant_name: offer.merchant_name ?? undefined,
    discount_percentage: offer.discount_percentage ?? undefined,
    discount_qualifier: offer.discount_qualifier,
    image_url: offer.image_url ?? undefined,
    valid_from: offer.valid_from ?? undefined,
    valid_to: offer.valid_to ?? undefined,
  }
  const merchantRaw = getMerchantName(asOffer)
  const merchant =
    !merchantRaw || merchantRaw === 'Unknown merchant'
      ? offer.bank || t('home.hero.eyebrow')
      : merchantRaw
  const imageSrc = resolveImageUrl(offer.image_url, API_BASE_URL)
  const logoSrc = resolveImageUrl(
    offer.merchant_logo_url || offer.bank_logo_url || null,
    API_BASE_URL
  )
  const badgeFallback =
    slide.banner.badgeText ||
    (offer.discount_percentage ? `${offer.discount_percentage}%` : t('home.hero.badge'))
  const ctaText = slide.banner.ctaText || t('home.hero.cta')
  const href = `/offers/${offer.id}`

  return (
    <div
      className={cn(
        'relative z-10 grid gap-6 sm:grid-cols-[1.25fr_auto] sm:items-center sm:gap-10',
        fullBleed
          ? cn(
              'mx-auto max-w-[1440px] px-4 pt-8 sm:px-6 sm:pt-11 lg:px-8 lg:pt-12',
              hasFooterSlot ? 'pb-6 sm:pb-7' : 'pb-12 sm:pb-14'
            )
          : 'p-6 pb-10 sm:p-9 sm:pb-11 lg:p-11'
      )}
    >
      <div className="space-y-4 sm:space-y-5">
        <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/20 px-3 py-1 text-[11px] font-semibold tracking-[0.14em] text-white/95 uppercase backdrop-blur-sm">
          <Sparkles className="size-3.5 text-accent" aria-hidden="true" />
          {slide.banner.title || t('home.hero.eyebrow')}
        </p>

        <div className="space-y-2.5 sm:space-y-3">
          <h2 className="font-display max-w-2xl text-3xl leading-[1.1] font-extrabold tracking-tight text-balance text-white sm:text-4xl lg:text-5xl">
            {merchant}
          </h2>
          <p className="line-clamp-2 max-w-xl text-sm leading-relaxed text-white/90 sm:text-base lg:text-lg">
            {title}
          </p>
          {slide.banner.subtitle ? (
            <p className="text-xs text-white/80 sm:text-sm">{slide.banner.subtitle}</p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          {offer.discount_percentage ? (
            <DiscountLabel offer={asOffer} variant="text" className="text-accent" />
          ) : (
            <span className="font-display text-lg font-extrabold tracking-tight text-accent">
              {badgeFallback}
            </span>
          )}
          <Button asChild size="lg" variant="accent" className="rounded-full px-7 font-bold shadow-md">
            <Link href={href}>
              {ctaText}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>

      <div className="relative mx-auto hidden w-full max-w-[11rem] flex-col items-center justify-center sm:mx-0 sm:flex sm:max-w-[13.5rem]">
        {imageSrc ? (
          <div className="overflow-hidden rounded-2xl border border-white/25 shadow-elevated">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageSrc}
              alt=""
              className="aspect-square w-full object-cover"
              loading="lazy"
              decoding="async"
            />
          </div>
        ) : logoSrc ? (
          <div className="relative flex size-36 items-center justify-center overflow-hidden rounded-2xl bg-black/20 ring-2 ring-white/25 sm:size-44">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logoSrc}
              alt=""
              className="max-h-[60%] max-w-[60%] object-contain"
              loading="lazy"
            />
          </div>
        ) : (
          <div className="relative flex size-36 flex-col items-center justify-center rounded-full bg-accent text-center shadow-elevated ring-4 ring-white/30 sm:size-44">
            <span className="px-3 font-display text-lg leading-tight font-black tracking-tight text-accent-foreground uppercase sm:text-xl">
              {badgeFallback}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

function BannerAtmosphere({
  festive,
  showIslandArt = false,
}: {
  festive: boolean
  showIslandArt?: boolean
}) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="absolute -top-24 -right-12 size-80 rounded-full bg-amber-300/25 blur-3xl" />
      <div className="absolute -bottom-24 -left-16 size-80 rounded-full bg-rose-950/35 blur-3xl" />

      {showIslandArt ? (
        <svg
          viewBox="0 0 360 320"
          fill="none"
          className="absolute right-2 bottom-0 hidden h-[92%] w-auto opacity-[0.22] md:block lg:right-[6%]"
        >
          <defs>
            <pattern id="sl-dots" x="0" y="0" width="8" height="8" patternUnits="userSpaceOnUse">
              <circle cx="3" cy="3" r="1.7" fill="white" />
            </pattern>
          </defs>
          {/* Stylized Sri Lanka island silhouette filled with subtle halftone dots */}
          <path
            d="M174 22 C188 26 196 42 204 62 C214 88 232 114 238 144 C244 176 238 210 220 238 C202 266 176 278 152 274 C128 270 112 250 108 222 C104 196 110 170 116 144 C122 118 124 92 138 66 C148 46 160 18 174 22 Z"
            fill="url(#sl-dots)"
          />
          {/* Minimalist stupa dome & spire silhouette at bottom right */}
          <path
            d="M210 318 C210 278 234 252 266 252 C298 252 322 278 322 318 Z"
            fill="white"
            fillOpacity="0.4"
          />
          <rect x="260" y="236" width="12" height="18" rx="2" fill="white" fillOpacity="0.45" />
          <path d="M266 206 L271 236 L261 236 Z" fill="white" fillOpacity="0.5" />
        </svg>
      ) : null}

      {festive ? (
        <>
          <div className="absolute top-8 right-[16%] size-2 rounded-full bg-accent/90" />
          <div className="absolute top-20 right-[30%] size-1.5 rounded-full bg-white/75" />
          <div className="absolute right-[10%] bottom-20 size-2.5 rounded-full bg-accent/70" />
        </>
      ) : null}
    </div>
  )
}
