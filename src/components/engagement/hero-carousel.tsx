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
 * Caps at 5 slides; auto-plays with pause-on-hover and manual controls.
 */
export function HeroCarousel({
  placement = 'homepage-hero',
  className,
  showFallback = true,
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
        className={cn('h-56 animate-pulse rounded-[1.75rem] bg-primary/15 sm:h-64', className)}
        aria-hidden="true"
      />
    )
  }

  if (slides.length === 0 && !showFallback) return null

  const active = slides[index]
  const title =
    active?.kind === 'featured_offer'
      ? active.offer.merchant_name || active.offer.title
      : active?.banner.title || t('home.hero.title')

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t('home.hero.title')}
      className={cn(
        'relative overflow-hidden rounded-[1.75rem] shadow-elevated motion-safe:animate-in motion-safe:fade-in motion-safe:duration-700',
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
        className="relative min-h-[16rem] bg-gradient-to-br from-[#8f0a22] via-primary to-[#e85d04] text-primary-foreground sm:min-h-[18rem]"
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
        <BannerAtmosphere festive={showFestiveMotifs} />

        {active?.kind === 'featured_offer' ? (
          <FeaturedOfferSlide slide={active} />
        ) : (
          <PromotionalSlide
            banner={active?.banner}
            fallbackTitle={t('home.hero.title')}
            fallbackSubtitle={t('home.hero.subtitle')}
            fallbackCta={t('home.hero.cta')}
            fallbackBadge={t('home.hero.badge')}
            eyebrow={t('home.hero.eyebrow')}
            ctaHint={t('home.hero.ctaHint')}
            limited={t('home.hero.limited')}
          />
        )}

        {slides.length > 1 ? (
          <>
            <div className="absolute inset-y-0 left-0 z-20 flex items-center pl-2 sm:pl-3">
              <button
                type="button"
                onClick={() => go(-1)}
                className="rounded-full bg-black/25 p-2 text-white backdrop-blur-sm transition hover:bg-black/40"
                aria-label="Previous slide"
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
              </button>
            </div>
            <div className="absolute inset-y-0 right-0 z-20 flex items-center pr-2 sm:pr-3">
              <button
                type="button"
                onClick={() => go(1)}
                className="rounded-full bg-black/25 p-2 text-white backdrop-blur-sm transition hover:bg-black/40"
                aria-label="Next slide"
              >
                <ArrowRight className="size-4" aria-hidden="true" />
              </button>
            </div>
            <div
              className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 gap-1.5"
              role="tablist"
              aria-label="Hero slides"
            >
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
                    i === index ? 'w-6 bg-white' : 'w-1.5 bg-white/45 hover:bg-white/70'
                  )}
                />
              ))}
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
  fallbackTitle,
  fallbackSubtitle,
  fallbackCta,
  fallbackBadge,
  eyebrow,
  ctaHint,
  limited,
}: {
  banner?: PublicBanner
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
    <div className="relative min-h-[16rem] sm:min-h-[18rem]">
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
          'relative z-10 grid gap-8 p-6 sm:items-center sm:gap-10 sm:p-9 lg:p-11',
          imageSrc ? 'sm:grid-cols-1' : 'sm:grid-cols-[1.2fr_auto]'
        )}
      >
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/20 px-3 py-1 text-[11px] font-semibold tracking-[0.16em] text-white/95 uppercase backdrop-blur-sm">
              <Sparkles className="size-3.5 text-accent" aria-hidden="true" />
              {eyebrow}
            </p>
            {imageSrc && banner?.badgeText ? (
              <span className="inline-flex items-center rounded-full bg-accent px-3 py-1 text-[11px] font-extrabold tracking-wide text-accent-foreground uppercase shadow-sm">
                {banner.badgeText}
              </span>
            ) : null}
          </div>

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
            <p className="text-xs text-white/75 sm:text-sm">{ctaHint}</p>
          </div>
        </div>

        {!imageSrc ? (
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

function FeaturedOfferSlide({ slide }: { slide: FeaturedSlide }) {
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
    <div className="relative z-10 grid gap-8 p-6 pb-10 sm:grid-cols-[1.2fr_auto] sm:items-center sm:gap-10 sm:p-9 sm:pb-11 lg:p-11">
      <div className="space-y-5">
        <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/15 px-3 py-1 text-[11px] font-semibold tracking-[0.16em] text-white/90 uppercase backdrop-blur-sm">
          <Sparkles className="size-3.5 text-accent" aria-hidden="true" />
          {slide.banner.title || t('home.hero.eyebrow')}
        </p>

        <div className="space-y-3">
          <h2 className="font-display max-w-xl text-3xl font-extrabold tracking-tight text-balance text-white sm:text-4xl lg:text-5xl">
            {merchant}
          </h2>
          <p className="max-w-lg text-base leading-relaxed text-white/90 sm:text-lg line-clamp-2">
            {title}
          </p>
          {slide.banner.subtitle ? (
            <p className="text-sm text-white/75">{slide.banner.subtitle}</p>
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
          <Button asChild size="lg" variant="accent" className="rounded-full px-7 font-bold">
            <Link href={href}>
              {ctaText}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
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
        ) : logoSrc ? (
          <div className="relative flex size-36 items-center justify-center overflow-hidden rounded-2xl bg-black/20 ring-2 ring-white/20 sm:size-44">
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
        </>
      ) : null}
    </div>
  )
}
