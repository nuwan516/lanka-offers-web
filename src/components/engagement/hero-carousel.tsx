'use client'

import Link from 'next/link'
import { ArrowRight, Calendar, Pause, Play } from 'lucide-react'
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
/** From this many slides, wide screens list them all beside the stage. */
const RAIL_FROM = 3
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

function slideText(slide: HeroSlide): { title: string; detail: string; image: string | null } {
  const { banner } = slide
  if (slide.kind === 'promotional') {
    return { title: banner.title, detail: banner.badgeText || banner.subtitle || '', image: banner.imageUrl ?? null }
  }
  const offer = toOffer(slide.offer)
  const name = getMerchantName(offer)
  const title = getDisplayTitle(offer)
  return {
    title: name === 'Unknown merchant' ? title : name,
    detail: title,
    image: slide.offer.image_url || slide.offer.merchant_logo_url || slide.offer.bank_logo_url || null,
  }
}

function toOffer(o: BannerFeaturedOffer): Offer {
  return {
    id: o.id,
    title: o.title,
    bank: o.bank,
    merchant_name: o.merchant_name ?? undefined,
    discount_percentage: o.discount_percentage ?? undefined,
    discount_qualifier: o.discount_qualifier,
  }
}

/**
 * Admin-driven homepage banner. Each slide is a large coupon: the message on a coloured
 * panel, a perforated edge, and the picture left uncovered beside it. Auto-plays (unless
 * reduced motion is on), pauses on hover, focus or the pause button, and can be changed
 * from the list, the progress bars, the arrow keys or a swipe.
 */
export function HeroCarousel({
  placement = 'homepage-hero',
  className,
  showFallback = true,
}: HeroCarouselProps) {
  const { t } = useI18n()
  const [banners, setBanners] = useState<PublicBanner[] | undefined>(undefined)
  const [siteEffect, setSiteEffect] = useState<PublicSiteEffect | null>(null)
  const [{ index, back }, setPosition] = useState({ index: 0, back: false })
  const [held, setHeld] = useState(false)
  const [stopped, setStopped] = useState(false)
  const touchStartX = useRef<number | null>(null)
  const paused = held || stopped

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
    setPosition({ index: 0, back: false })
  }, [slides.length])

  const go = useCallback(
    (dir: -1 | 1) => {
      if (slides.length <= 1) return
      setPosition((p) => ({ index: (p.index + dir + slides.length) % slides.length, back: dir < 0 }))
    },
    [slides.length]
  )
  const select = (i: number) => setPosition((p) => ({ index: i, back: i < p.index }))

  if (banners === undefined) {
    return (
      <div
        className={cn('min-h-[25rem] animate-pulse rounded-2xl bg-primary/15 sm:min-h-[24rem]', className)}
        aria-hidden="true"
      />
    )
  }

  if (slides.length === 0 && !showFallback) return null

  const active = slides[index]
  const festive = siteEffect?.show === true && siteEffect.effectType !== 'none'
  const hasRail = slides.length >= RAIL_FROM
  const progress = (
    <span
      className="hero-progress absolute inset-0 bg-primary-fill"
      style={
        {
          '--hero-duration': `${AUTO_MS}ms`,
          animationPlayState: paused ? 'paused' : 'running',
        } as React.CSSProperties
      }
      onAnimationEnd={() => go(1)}
    />
  )
  const pauseButton = (
    <button
      type="button"
      onClick={() => setStopped((v) => !v)}
      aria-label={t(stopped ? 'home.hero.play' : 'home.hero.pause')}
      className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground motion-reduce:hidden"
    >
      {stopped ? <Play className="size-4" aria-hidden="true" /> : <Pause className="size-4" aria-hidden="true" />}
    </button>
  )
  const counter = (
    <span className="text-sm font-semibold text-muted-foreground tabular-nums">
      {index + 1} / {slides.length}
    </span>
  )

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t('home.hero.title')}
      className={cn(
        'relative touch-pan-y overflow-hidden rounded-2xl border border-border bg-card shadow-card',
        hasRail && 'lg:grid lg:grid-cols-[minmax(0,1fr)_19rem]',
        className
      )}
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocusCapture={() => setHeld(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHeld(false)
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
      <div className="grid min-w-0">
        {slides.length === 0 ? (
          <HeroSlideFrame active media={<CardsArtwork />}>
            <PromotionalCopy festive={festive} />
          </HeroSlideFrame>
        ) : (
          slides.map((slide, i) => (
            <HeroSlideFrame
              key={slide.key}
              active={i === index}
              back={back}
              banner={slide.banner}
              media={<SlideMedia slide={slide} priority={i === 0} />}
            >
              {slide.kind === 'featured_offer' ? (
                <FeaturedOfferCopy slide={slide} festive={festive} />
              ) : (
                <PromotionalCopy banner={slide.banner} festive={festive} />
              )}
            </HeroSlideFrame>
          ))
        )}
      </div>

      {hasRail ? (
        <div className="hidden min-w-0 flex-col border-l border-border lg:flex">
          <div className="flex items-center justify-between gap-2 border-b border-border py-2 pr-2 pl-4">
            <p className="font-display text-sm font-bold">{t('home.hero.rail')}</p>
            <span className="flex items-center gap-1">
              {counter}
              {pauseButton}
            </span>
          </div>
          <div className="flex flex-1 flex-col" role="tablist" aria-orientation="vertical" aria-label={t('home.hero.rail')}>
            {slides.map((slide, i) => {
              const text = slideText(slide)
              const selected = i === index
              return (
                <button
                  key={slide.key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => select(i)}
                  className={cn(
                    'relative flex min-h-16 flex-1 cursor-pointer items-center gap-3 border-b border-border px-4 py-2 text-left transition-colors last:border-b-0',
                    selected ? 'bg-primary-soft' : 'hover:bg-muted'
                  )}
                >
                  <OfferImage
                    imageUrl={text.image}
                    alt=""
                    name={text.title.slice(0, 1)}
                    className="aspect-square w-11 shrink-0 rounded-md border border-border [&_img]:p-1"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold">{text.title}</span>
                    {text.detail ? (
                      <span className="block truncate text-xs text-muted-foreground">{text.detail}</span>
                    ) : null}
                  </span>
                  {selected ? <span className="absolute inset-x-0 bottom-0 h-[3px]">{progress}</span> : null}
                </button>
              )
            })}
          </div>
        </div>
      ) : null}

      {slides.length > 1 ? (
        <div className={cn('flex items-center gap-2 py-1 pr-2 pl-5 sm:pl-9', hasRail && 'lg:hidden')}>
          <div className="flex flex-1 gap-1.5" role="tablist" aria-label={t('home.hero.rail')}>
            {slides.map((slide, i) => (
              <button
                key={slide.key}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={slideText(slide).title}
                onClick={() => select(i)}
                className="max-w-16 flex-1 cursor-pointer py-4"
              >
                <span className={cn('relative block h-1 overflow-hidden rounded-sm', i === index ? 'bg-primary-fill/30' : 'bg-border')}>
                  {i === index ? progress : null}
                </span>
              </button>
            ))}
          </div>
          {counter}
          {pauseButton}
        </div>
      ) : null}
      {/* Announced only while a person is in control, not on every automatic change. */}
      <span className="sr-only" aria-live={paused ? 'polite' : 'off'}>
        {active ? slideText(active).title : t('home.hero.title')}
      </span>
    </section>
  )
}

/** The coupon itself: picture and copy panel, joined by a perforated edge. */
function HeroSlideFrame({
  active,
  back = false,
  banner,
  media,
  children,
}: {
  active: boolean
  back?: boolean
  banner?: PublicBanner
  media: React.ReactNode
  children: React.ReactNode
}) {
  const style: React.CSSProperties & Record<`--${string}`, string> = {}
  if (banner?.backgroundColor) style['--hero-panel'] = banner.backgroundColor
  if (banner?.textColor) style.color = banner.textColor

  return (
    <div
      className="hero-slide grid min-w-0 grid-rows-[9rem_1fr] text-white sm:min-h-[24rem] sm:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] sm:grid-rows-1"
      data-active={active}
      data-back={back}
      inert={!active}
      style={style}
    >
      <div className="hero-panel relative order-last flex min-w-0 items-center p-5 sm:order-first sm:p-9">
        <div className="hero-copy flex w-full min-w-0 flex-col items-start gap-3 sm:gap-4">{children}</div>
      </div>
      <div className="hero-media relative min-w-0 overflow-hidden bg-white">{media}</div>
    </div>
  )
}

function SlideMedia({ slide, priority }: { slide: HeroSlide; priority: boolean }) {
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const text = slideText(slide)
  if (slide.kind === 'featured_offer') {
    // Shop logos are shown whole; photos fill the space.
    return (
      <>
        {/* Seen while the picture loads. */}
        <span
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center p-8 text-center font-display text-xl font-bold text-black/35"
        >
          {text.title}
        </span>
        <OfferImage
          imageUrl={text.image}
          alt={text.title}
          name={text.title}
          priority={priority}
          className="absolute inset-0 aspect-auto bg-transparent [&_img]:bg-white [&_img]:sm:p-10"
        />
      </>
    )
  }
  const src = state === 'failed' ? null : resolveImageUrl(text.image, API_BASE_URL)
  return (
    <>
      <CardsArtwork />
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          // A picture that finished before hydration never fires onLoad.
          ref={(img) => {
            if (img?.complete && img.naturalWidth) setState('ready')
          }}
          src={src}
          alt=""
          decoding="async"
          onLoad={() => setState('ready')}
          onError={() => setState('failed')}
          className={cn(
            'absolute inset-0 h-full w-full bg-white object-cover transition-opacity duration-500',
            state === 'ready' ? 'opacity-100' : 'opacity-0'
          )}
        />
      ) : null}
    </>
  )
}

/** Drawn stand-in for a campaign without a picture: a fan of bank cards on gold. */
function CardsArtwork() {
  return (
    <svg
      viewBox="0 0 400 300"
      preserveAspectRatio="xMidYMid slice"
      className="hero-photo absolute inset-0 h-full w-full bg-[#f5c518]"
      aria-hidden="true"
    >
      <g fill="none" stroke="#e0ae00" strokeWidth="2">
        {[70, 115, 160, 205, 250].map((r) => (
          <circle key={r} cx="200" cy="300" r={r} />
        ))}
      </g>
      {[
        { turn: -16, fill: '#3b1d0f' },
        { turn: -4, fill: '#fffaf7' },
        { turn: 9, fill: '#c8102e' },
      ].map(({ turn, fill }) => (
        <g key={turn} transform={`rotate(${turn} 200 330)`}>
          <rect x="105" y="82" width="190" height="120" rx="11" fill={fill} />
          <rect x="123" y="106" width="28" height="21" rx="4" fill="#f5c518" stroke="#b88a00" />
          <path
            d="M123 160h94M123 178h52"
            stroke={fill === '#fffaf7' ? '#c8102e' : '#ffffff'}
            strokeWidth="7"
            strokeLinecap="round"
            opacity=".75"
          />
        </g>
      ))}
    </svg>
  )
}

/** Small label above the slide title. */
function HeroEyebrow({ children }: { children: React.ReactNode }) {
  return <p className="max-w-full truncate text-sm font-semibold opacity-90">{children}</p>
}

const TITLE_CLASS =
  'line-clamp-3 max-w-full break-words font-display text-3xl leading-[1.12] font-bold tracking-tight text-balance lg:text-[2.6rem]'
const TICKET_CLASS = 'hero-ticket max-w-full bg-accent px-6 py-2 text-accent-foreground'

function PromotionalCopy({ banner, festive }: { banner?: PublicBanner; festive: boolean }) {
  const { t } = useI18n()
  const subtitle = banner ? banner.subtitle : t('home.hero.subtitle')
  const href = banner?.ctaUrl || '/explore'
  const external = /^https?:\/\//i.test(href)
  const label = (
    <>
      {banner?.ctaText || t(external ? 'home.hero.more' : 'home.hero.cta')}
      <ArrowRight className="size-4" aria-hidden="true" />
    </>
  )

  return (
    <>
      <HeroEyebrow>{festive ? t('home.hero.eyebrow') : t('home.eyebrow')}</HeroEyebrow>
      <h2 className={TITLE_CLASS}>{banner?.title || t('home.hero.title')}</h2>
      {banner?.badgeText ? (
        <p className={cn(TICKET_CLASS, 'font-display text-xl font-bold')}>{banner.badgeText}</p>
      ) : null}
      {subtitle ? <p className="line-clamp-3 max-w-md leading-relaxed">{subtitle}</p> : null}
      <Button asChild size="lg" variant="accent" className="mt-1 font-bold">
        {external ? (
          <a href={href} target="_blank" rel="noopener noreferrer">
            {label}
          </a>
        ) : (
          <Link href={href}>{label}</Link>
        )}
      </Button>
    </>
  )
}

function FeaturedOfferCopy({ slide, festive }: { slide: FeaturedSlide; festive: boolean }) {
  const { t, lang } = useI18n()
  const { banner } = slide
  const offer = toOffer(slide.offer)
  const { title: merchant, detail } = slideText(slide)

  return (
    <>
      <HeroEyebrow>{banner.title || (festive ? t('home.hero.eyebrow') : t('home.eyebrow'))}</HeroEyebrow>
      <h2 className={TITLE_CLASS}>{merchant}</h2>
      <DiscountLabel offer={offer} className={cn(TICKET_CLASS, 'text-2xl text-accent-foreground sm:text-3xl')} />
      {detail !== merchant ? <p className="hidden max-w-md sm:line-clamp-2 leading-relaxed">{detail}</p> : null}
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
      <Button asChild size="lg" variant="accent" className="mt-1 font-bold">
        <Link href={`/offers/${offer.id}`}>
          {banner.ctaText || t('offer.viewOffer')}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </Button>
    </>
  )
}
