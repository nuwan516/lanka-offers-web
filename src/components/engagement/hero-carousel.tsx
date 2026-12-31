'use client'

import Link from 'next/link'
import { ArrowLeft, ArrowRight, Calendar } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { BankBadge } from '@/components/shared/bank-badge'
import { DiscountLabel } from '@/components/shared/discount-badge'
import { OfferImage } from '@/features/offers/components/offer-image'
import { fetchBanners, fetchSiteEffects } from '@/services/api/engagement'
import { resolveImageUrl } from '@/lib/image-url'
import { formatDate, getDisplayTitle, getMerchantName } from '@/lib/offers'
import { API_BASE_URL } from '@/services/api/client'
import { useI18n } from '@/i18n'
import { cn } from '@/lib/utils'
import type {
  BannerFeaturedOffer,
  BannerPlacement,
  Offer,
  PublicBanner,
  PublicSiteEffect,
} from '@/types'

const MAX_SLIDES = 6
const AUTO_MS = 6500
/** Horizontal finger travel that counts as a swipe. */
const SWIPE_PX = 48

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
 * Caps at 6 slides; auto-plays (unless reduced motion is on), pauses on hover and
 * focus, and can be changed with the arrows, the progress bars or a swipe.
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
  const touchStartX = useRef<number | null>(null)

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

  if (banners === undefined) {
    return (
      <div
        className={cn('min-h-[22rem] animate-pulse rounded-2xl bg-primary/15 lg:min-h-[25rem]', className)}
        aria-hidden="true"
      />
    )
  }

  if (slides.length === 0 && !showFallback) return null

  const active = slides[index]
  const activeTitle =
    active?.kind === 'featured_offer'
      ? active.offer.merchant_name || active.offer.title
      : active?.banner.title || t('home.hero.title')
  const festive = siteEffect?.show === true && siteEffect.effectType === 'snow'

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t('home.hero.title')}
      className={cn('relative grid touch-pan-y overflow-hidden rounded-2xl bg-[#4a0510] text-white', className)}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false)
      }}
      onKeyDown={(e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
        e.preventDefault()
        go(e.key === 'ArrowLeft' ? -1 : 1)
      }}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0].clientX
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return
        const travel = e.changedTouches[0].clientX - touchStartX.current
        touchStartX.current = null
        if (Math.abs(travel) >= SWIPE_PX) go(travel < 0 ? 1 : -1)
      }}
    >
      {slides.length === 0 ? (
        <HeroSlideFrame active shift="0">
          <PromotionalSlide festive={festive} />
        </HeroSlideFrame>
      ) : (
        slides.map((slide, i) => (
          <HeroSlideFrame
            key={slide.key}
            active={i === index}
            shift={i < index ? '-4rem' : '4rem'}
            banner={slide.banner}
            // Featured offers show their own picture beside the copy.
            imageUrl={slide.kind === 'promotional' ? slide.banner.imageUrl : null}
          >
            {slide.kind === 'featured_offer' ? (
              <FeaturedOfferSlide slide={slide} festive={festive} />
            ) : (
              <PromotionalSlide banner={slide.banner} festive={festive} />
            )}
          </HeroSlideFrame>
        ))
      )}

      {slides.length > 1 ? (
        <div className="absolute inset-x-6 bottom-5 z-20 flex items-center gap-4 sm:inset-x-10">
          <div className="flex flex-1 gap-2" role="tablist" aria-label="Hero slides">
            {slides.map((slide, i) => (
              <button
                key={slide.key}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Slide ${i + 1}`}
                onClick={() => setIndex(i)}
                className="max-w-16 flex-1 cursor-pointer py-3"
              >
                <span className="block h-[3px] overflow-hidden bg-white/35">
                  {i === index ? (
                    <span
                      className="hero-progress block h-full bg-accent"
                      style={
                        {
                          '--hero-duration': `${AUTO_MS}ms`,
                          animationPlayState: paused ? 'paused' : 'running',
                        } as React.CSSProperties
                      }
                      onAnimationEnd={() => go(1)}
                    />
                  ) : null}
                </span>
              </button>
            ))}
          </div>
          <div className="hidden gap-2 sm:flex">
            <button type="button" onClick={() => go(-1)} className={ARROW_CLASS} aria-label="Previous slide">
              <ArrowLeft className="size-4" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => go(1)} className={ARROW_CLASS} aria-label="Next slide">
              <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}
      {/* Announced only while a person is in control, not on every automatic change. */}
      <span className="sr-only" aria-live={paused ? 'polite' : 'off'}>
        {activeTitle}
      </span>
    </section>
  )
}

const ARROW_CLASS =
  'inline-flex size-10 cursor-pointer items-center justify-center rounded-md border border-white/40 bg-black/30 text-white transition-colors hover:bg-black/55'

/** One slide's background: the admin's picture or colour, otherwise the brand gradient. */
function HeroSlideFrame({
  active,
  shift,
  banner,
  imageUrl,
  children,
}: {
  active: boolean
  /** Where an inactive slide waits: left of the active one, or right of it. */
  shift: string
  banner?: PublicBanner
  imageUrl?: string | null
  children: React.ReactNode
}) {
  const image = resolveImageUrl(imageUrl, API_BASE_URL)
  const style: React.CSSProperties & Record<`--${string}`, string> = { '--hero-shift': shift }
  if (banner?.backgroundColor) style.background = banner.backgroundColor
  if (banner?.textColor) style.color = banner.textColor

  return (
    <div
      className="hero-slide relative flex min-h-[22rem] items-end overflow-hidden bg-[linear-gradient(115deg,#4a0510_0%,var(--primary-fill)_46%,#e85d04_100%)] sm:items-center lg:min-h-[25rem]"
      data-active={active}
      inert={!active}
      style={style}
    >
      {image ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt="" className="hero-media absolute inset-0 h-full w-full object-cover" decoding="async" />
          {/* Darkens only the side the copy sits on, so the picture stays visible. */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/55 to-black/10 sm:bg-gradient-to-r sm:from-black/80 sm:via-black/50 sm:to-transparent"
          />
        </>
      ) : null}
      {children}
    </div>
  )
}

/** Small label above the slide title. */
function HeroEyebrow({ children }: { children: React.ReactNode }) {
  return <p className="border-l-[3px] border-accent pl-3 text-sm font-semibold">{children}</p>
}

const TITLE_CLASS = 'font-display text-3xl leading-tight font-bold tracking-tight text-balance sm:text-5xl'

function PromotionalSlide({ banner, festive }: { banner?: PublicBanner; festive: boolean }) {
  const { t } = useI18n()
  const subtitle = banner ? banner.subtitle : t('home.hero.subtitle')
  const href = banner?.ctaUrl || '/explore'
  const label = (
    <>
      {banner?.ctaText || t('home.hero.cta')}
      <ArrowRight className="size-4" aria-hidden="true" />
    </>
  )

  return (
    <div className="hero-copy relative z-10 w-full max-w-2xl space-y-4 p-6 pb-16 sm:p-10 sm:pb-20">
      <HeroEyebrow>{festive ? t('home.hero.eyebrow') : t('home.eyebrow')}</HeroEyebrow>
      <h2 className={TITLE_CLASS}>{banner?.title || t('home.hero.title')}</h2>
      {subtitle ? <p className="max-w-lg text-base leading-relaxed sm:text-lg">{subtitle}</p> : null}
      <div className="flex flex-wrap items-center gap-4 pt-1">
        <Button asChild size="lg" variant="accent" className="font-bold">
          {/^https?:\/\//i.test(href) ? (
            <a href={href} target="_blank" rel="noopener noreferrer">
              {label}
            </a>
          ) : (
            <Link href={href}>{label}</Link>
          )}
        </Button>
        {banner?.badgeText ? <p className="font-display text-xl font-bold text-accent">{banner.badgeText}</p> : null}
      </div>
    </div>
  )
}

function FeaturedOfferSlide({ slide, festive }: { slide: FeaturedSlide; festive: boolean }) {
  const { t, lang } = useI18n()
  const { banner } = slide
  const offer: Offer = {
    id: slide.offer.id,
    title: slide.offer.title,
    bank: slide.offer.bank,
    merchant_name: slide.offer.merchant_name ?? undefined,
    discount_percentage: slide.offer.discount_percentage ?? undefined,
    discount_qualifier: slide.offer.discount_qualifier,
  }
  const title = getDisplayTitle(offer)
  const merchantName = getMerchantName(offer)
  const merchant = merchantName === 'Unknown merchant' ? title : merchantName
  const image = slide.offer.image_url || slide.offer.merchant_logo_url || slide.offer.bank_logo_url

  return (
    <div className="relative z-10 grid w-full items-center gap-6 p-6 pb-16 sm:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] sm:gap-10 sm:p-10 sm:pb-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
      <div className="hero-copy min-w-0 space-y-4">
        <HeroEyebrow>{banner.title || (festive ? t('home.hero.eyebrow') : t('home.eyebrow'))}</HeroEyebrow>
        <h2 className={TITLE_CLASS}>{merchant}</h2>
        <DiscountLabel offer={offer} className="text-2xl text-accent sm:text-3xl" />
        <div className="space-y-2 text-base leading-relaxed">
          {title !== merchant ? <p className="line-clamp-2 max-w-lg">{title}</p> : null}
          <p className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm">
            {offer.bank ? (
              <BankBadge
                bankName={offer.bank}
                logoUrl={slide.offer.bank_logo_url}
                className="text-sm text-current [&>span]:text-current"
              />
            ) : null}
            {slide.offer.valid_to ? (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="size-4" aria-hidden="true" />
                {t('offer.validUntil')} {formatDate(slide.offer.valid_to, lang)}
              </span>
            ) : null}
          </p>
        </div>
        <Button asChild size="lg" variant="accent" className="font-bold">
          <Link href={`/offers/${offer.id}`}>
            {banner.ctaText || t('offer.viewOffer')}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>
      {image ? (
        <div className="order-first overflow-hidden rounded-lg sm:order-none">
          <OfferImage imageUrl={image} alt={`${merchant} promotion`} name={merchant} className="aspect-[3/1] sm:aspect-[4/3]" />
        </div>
      ) : null}
    </div>
  )
}
