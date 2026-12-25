'use client'

import Link from 'next/link'
import { ArrowLeft, ArrowRight, Check, Sparkles } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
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
 * Caps at 6 slides; auto-plays with pause-on-hover and manual controls.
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
    // Each request is cancelled on unmount (Strict Mode also replays this in development),
    // so a cancelled or failed request settles quietly instead of an unhandled rejection.
    fetchBanners(placement, controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) setBanners(items)
      })
      .catch(() => {
        // No banners reachable: show the default slide rather than an endless skeleton.
        if (!controller.signal.aborted) setBanners([])
      })
    fetchSiteEffects(controller.signal)
      .then((effect) => {
        if (!controller.signal.aborted) setSiteEffect(effect)
      })
      .catch(() => {})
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
      <div className={cn('min-h-[19rem] sm:min-h-[23rem] lg:min-h-[26rem]', className)} aria-hidden="true">
        <Skeleton className="h-full min-h-[19rem] w-full rounded-[1.75rem] sm:min-h-[23rem] sm:rounded-[2rem] lg:min-h-[26rem]" />
      </div>
    )
  }

  if (slides.length === 0 && !showFallback) return null

  const active = slides[index]
  const title =
    active?.kind === 'featured_offer'
      ? active.offer.merchant_name || active.offer.title
      : active?.banner.title || t('home.hero.title')

  // An admin may choose a custom background and/or text colour for a banner.
  const heroStyle: React.CSSProperties & Record<`--${string}`, string> = {}
  if (active?.banner.backgroundColor) heroStyle.backgroundColor = active.banner.backgroundColor
  if (active?.banner.textColor) heroStyle['--hero-fg'] = active.banner.textColor
  const activeImage =
    active?.kind === 'promotional' ? resolveImageUrl(active.banner.imageUrl, API_BASE_URL) : null

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t('home.hero.title')}
      className={cn(
        'relative overflow-hidden rounded-[1.75rem] shadow-elevated motion-safe:animate-in motion-safe:fade-in motion-safe:duration-700 sm:rounded-[2rem]',
        className
      )}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false)
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') {
          e.preventDefault()
          go(-1)
        } else if (e.key === 'ArrowRight') {
          e.preventDefault()
          go(1)
        }
      }}
    >
      <div
        className="relative min-h-[19rem] bg-[linear-gradient(115deg,#4a0510_0%,var(--primary-fill)_46%,#e85d04_100%)] text-[var(--hero-fg,#ffffff)] sm:min-h-[23rem] lg:min-h-[26rem]"
        style={heroStyle}
      >
        <BannerAtmosphere festive={showFestiveMotifs} />

        {activeImage ? (
          <>
            {/* Full-bleed promotional image with a scrim so the copy stays readable. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={activeImage}
              src={activeImage}
              alt=""
              className="absolute inset-0 h-full w-full object-cover motion-safe:animate-in motion-safe:fade-in motion-safe:duration-700"
              loading="eager"
              decoding="async"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/60 to-black/30"
            />
          </>
        ) : null}

        {/* Keyed by slide so each change fades and lifts the new content in. */}
        <div
          key={active?.key ?? 'fallback'}
          className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-6 motion-safe:duration-500"
        >
          {active?.kind === 'featured_offer' ? (
            <FeaturedOfferSlide slide={active} />
          ) : (
            <PromotionalSlide
              banner={active?.banner}
              hasImage={Boolean(activeImage)}
              fallbackTitle={t('home.hero.title')}
              fallbackSubtitle={t('home.hero.subtitle')}
              fallbackCta={t('home.hero.cta')}
              fallbackBadge={t('home.hero.badge')}
              eyebrow={t('home.hero.eyebrow')}
              ctaHint={t('home.hero.ctaHint')}
              limited={t('home.hero.limited')}
            />
          )}
        </div>

        {slides.length > 1 ? (
          <>
            <div className="absolute inset-y-0 left-0 z-20 flex items-center pl-2 sm:pl-4">
              <button
                type="button"
                onClick={() => go(-1)}
                className="press inline-flex size-9 items-center justify-center rounded-full border border-current/20 bg-black/20 text-current backdrop-blur-md hover:scale-105 hover:bg-black/35 sm:size-10"
                aria-label="Previous slide"
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
              </button>
            </div>
            <div className="absolute inset-y-0 right-0 z-20 flex items-center pr-2 sm:pr-4">
              <button
                type="button"
                onClick={() => go(1)}
                className="press inline-flex size-9 items-center justify-center rounded-full border border-current/20 bg-black/20 text-current backdrop-blur-md hover:scale-105 hover:bg-black/35 sm:size-10"
                aria-label="Next slide"
              >
                <ArrowRight className="size-4" aria-hidden="true" />
              </button>
            </div>
            <div className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 gap-1.5" role="tablist" aria-label="Hero slides">
              {slides.map((slide, i) => (
                <button
                  key={slide.key}
                  type="button"
                  role="tab"
                  aria-selected={i === index}
                  aria-label={`Slide ${i + 1}`}
                  onClick={() => setIndex(i)}
                  className={cn(
                    'h-1.5 cursor-pointer rounded-full transition-all duration-300',
                    i === index ? 'w-8 bg-current' : 'w-1.5 bg-current/40 hover:bg-current/70'
                  )}
                />
              ))}
            </div>
            <p className="absolute right-4 bottom-3.5 z-20 hidden font-display text-xs font-bold tracking-wide tabular-nums opacity-70 sm:block" aria-hidden="true">
              {index + 1} / {slides.length}
            </p>
          </>
        ) : null}
      </div>
      <span className="sr-only" aria-live="polite">
        {title}
      </span>
    </section>
  )
}

/** Small label above the slide title. */
function HeroEyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="inline-flex items-center gap-2 rounded-full border border-current/20 bg-black/20 px-3 py-1 text-[11px] font-bold tracking-[0.14em] uppercase backdrop-blur-sm">
      <Sparkles className="size-3.5 text-accent" aria-hidden="true" />
      {children}
    </p>
  )
}

const TRUST_CHIPS = ['deals', 'trusted', 'islandwide'] as const

function TrustChips() {
  const { t } = useI18n()
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium opacity-85">
      {TRUST_CHIPS.map((chip) => (
        <li key={chip} className="inline-flex items-center gap-1.5">
          <Check className="size-3.5 text-accent" aria-hidden="true" strokeWidth={3} />
          {t(`home.hero.chip.${chip}`)}
        </li>
      ))}
    </ul>
  )
}

function PromotionalSlide({
  banner,
  hasImage,
  fallbackTitle,
  fallbackSubtitle,
  fallbackCta,
  fallbackBadge,
  eyebrow,
  ctaHint,
  limited,
}: {
  banner?: PublicBanner
  /** The banner image is rendered behind this slide by the carousel. */
  hasImage: boolean
  fallbackTitle: string
  fallbackSubtitle: string
  fallbackCta: string
  fallbackBadge: string
  eyebrow: string
  ctaHint: string
  limited: string
}) {
  const { t } = useI18n()
  const title = banner?.title || fallbackTitle
  const subtitle = banner?.subtitle || fallbackSubtitle
  const ctaText = banner?.ctaText || fallbackCta
  const ctaHref = banner?.ctaUrl || '/explore'
  const badgeText = banner?.badgeText || fallbackBadge
  const external = Boolean(banner?.ctaUrl && /^https?:\/\//i.test(banner.ctaUrl))

  const cta = external ? (
    <Button asChild size="lg" variant="accent" className="font-bold">
      <a href={ctaHref} target="_blank" rel="noopener noreferrer">
        {ctaText}
        <ArrowRight className="size-4" aria-hidden="true" />
      </a>
    </Button>
  ) : (
    <Button asChild size="lg" variant="accent" className="font-bold">
      <Link href={ctaHref}>
        {ctaText}
        <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </Button>
  )

  return (
    <div className="relative z-10 p-6 pb-12 sm:p-10 sm:pb-14 lg:p-14">
      {hasImage ? (
        // Over a photo: single column of copy on the left, no coupon card.
        <div className="max-w-xl space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <HeroEyebrow>{banner ? eyebrow : t('home.eyebrow')}</HeroEyebrow>
            {banner?.badgeText ? (
              <span className="inline-flex items-center rounded-full bg-accent px-3 py-1 text-[11px] font-extrabold tracking-wide text-accent-foreground uppercase shadow-sm">
                {banner.badgeText}
              </span>
            ) : null}
          </div>
          <div className="space-y-3">
            <h2 className="font-display max-w-xl text-3xl leading-tight font-extrabold tracking-tight text-balance sm:text-5xl">
              {title}
            </h2>
            {subtitle ? <p className="max-w-lg text-base leading-relaxed opacity-90 sm:text-lg">{subtitle}</p> : null}
          </div>
          <div className="flex flex-wrap items-center gap-4 pt-1">
            {cta}
            <TrustChips />
          </div>
        </div>
      ) : (
        <div className="grid gap-8 sm:grid-cols-[1.25fr_auto] sm:items-center sm:gap-12">
          <div className="max-w-xl space-y-5">
            <HeroEyebrow>{banner ? eyebrow : t('home.eyebrow')}</HeroEyebrow>
            <div className="space-y-3">
              <h2 className="font-display text-4xl leading-[1.05] font-extrabold tracking-tight text-balance sm:text-5xl lg:text-6xl">
                {title}
              </h2>
              {subtitle ? <p className="max-w-lg text-base leading-relaxed opacity-90 sm:text-lg">{subtitle}</p> : null}
            </div>
            <div className="flex flex-wrap items-center gap-4 pt-1">
              {cta}
              <TrustChips />
            </div>
          </div>
          <CouponCard badgeText={badgeText} limited={limited} hint={ctaHint} />
        </div>
      )}
    </div>
  )
}

/** Ticket-style card shown beside the copy when a banner has no image. */
function CouponCard({ badgeText, limited, hint }: { badgeText: string; limited: string; hint: string }) {
  return (
    <div className="relative mx-auto w-full max-w-[15rem] sm:mx-0 sm:max-w-[17rem]">
      <div className="relative -rotate-3 rounded-[1.375rem] bg-card p-5 text-card-foreground shadow-[0_24px_60px_-12px_rgb(0_0_0/55%)] ring-1 ring-white/40 transition-transform duration-500 motion-safe:hover:rotate-0 sm:p-6">
        <p className="eyebrow-label">{limited}</p>
        <p className="mt-2 font-display text-4xl font-black tracking-tight text-primary sm:text-5xl">{badgeText}</p>
        <div className="relative my-4 border-t-2 border-dashed border-border">
          <span aria-hidden="true" className="absolute -top-2.5 -left-7 size-5 rounded-full bg-primary-fill" />
          <span aria-hidden="true" className="absolute -top-2.5 -right-7 size-5 rounded-full bg-primary-fill" />
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p>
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
  const logoSrc = resolveImageUrl(offer.merchant_logo_url || offer.bank_logo_url || null, API_BASE_URL)
  const badgeFallback =
    slide.banner.badgeText || (offer.discount_percentage ? `${offer.discount_percentage}%` : t('home.hero.badge'))
  const ctaText = slide.banner.ctaText || t('home.hero.cta')
  const href = `/offers/${offer.id}`

  return (
    <div className="relative z-10 grid gap-8 p-6 pb-12 sm:grid-cols-[1.25fr_auto] sm:items-center sm:gap-12 sm:p-10 sm:pb-14 lg:p-14">
      <div className="max-w-xl space-y-5">
        <HeroEyebrow>{slide.banner.title || t('home.hero.eyebrow')}</HeroEyebrow>
        <div className="space-y-3">
          <h2 className="font-display text-4xl leading-[1.05] font-extrabold tracking-tight text-balance sm:text-5xl lg:text-6xl">
            {merchant}
          </h2>
          <p className="max-w-lg text-base leading-relaxed opacity-90 sm:text-lg">{title}</p>
          {slide.banner.subtitle ? <p className="text-sm opacity-75">{slide.banner.subtitle}</p> : null}
        </div>
        <div className="flex flex-wrap items-center gap-4 pt-1">
          <DiscountLabel offer={asOffer} variant="text" className="text-3xl text-accent sm:text-4xl" />
          <Button asChild size="lg" variant="accent" className="font-bold">
            <Link href={href}>
              {ctaText}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>

      <div className="relative mx-auto w-full max-w-[15rem] sm:mx-0 sm:max-w-[17rem]">
        {imageSrc ? (
          <div className="rotate-2 overflow-hidden rounded-[1.375rem] bg-black/20 shadow-[0_24px_60px_-12px_rgb(0_0_0/55%)] ring-1 ring-white/30">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageSrc} alt="" className="aspect-square w-full object-cover" loading="lazy" decoding="async" />
          </div>
        ) : logoSrc ? (
          <div className="flex aspect-square rotate-2 items-center justify-center overflow-hidden rounded-[1.375rem] bg-card shadow-[0_24px_60px_-12px_rgb(0_0_0/55%)] ring-1 ring-white/30">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logoSrc} alt="" className="max-h-[55%] max-w-[55%] object-contain" loading="lazy" />
          </div>
        ) : (
          <CouponCard badgeText={badgeFallback} limited={t('home.hero.limited')} hint={t('home.hero.ctaHint')} />
        )}
      </div>
    </div>
  )
}

function BannerAtmosphere({ festive }: { festive: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="absolute -top-24 -right-16 size-80 rounded-full bg-accent/25 blur-3xl" />
      <div className="absolute -bottom-32 -left-20 size-96 rounded-full bg-black/30 blur-3xl" />
      {/* Fine dot grid for texture; invisible on busy images because of the scrim. */}
      <div className="absolute inset-0 opacity-[0.12] [background-image:radial-gradient(currentColor_1px,transparent_1px)] [background-size:22px_22px]" />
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
