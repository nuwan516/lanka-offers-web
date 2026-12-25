'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowUpRight, Calendar, Check, CreditCard, MapPin, Percent, Search, Sparkles } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { OfferCard } from '@/features/offers'
import { OfferGridSkeleton } from '@/components/shared/skeletons'
import { ErrorState } from '@/components/shared/error-state'
import { EmptyState } from '@/components/shared/empty-state'
import { HeroCarousel } from '@/components/engagement/hero-carousel'
import { SeasonalOverlay } from '@/components/engagement/seasonal-overlay'
import { SectionHeader } from '@/components/shared/section-header'
import { BankMonogram } from '@/components/shared/bank-badge'
import { useI18n } from '@/i18n'
import { useCategories } from '@/hooks/use-categories'
import { usePagedOffers } from '@/hooks/use-paged-offers'
import { useReferenceData } from '@/hooks/use-reference-data'
import { BANKS, bankTone, resolveBankLogoSrc } from '@/lib/banks'
import { isExpired } from '@/lib/offers'
import { slugify } from '@/lib/slugs'
import { cn } from '@/lib/utils'

const GUIDE = [
  { key: 'upTo', icon: Percent, tone: 'bank-tone-1' },
  { key: 'cards', icon: CreditCard, tone: 'bank-tone-3' },
  { key: 'dates', icon: Calendar, tone: 'bank-tone-2' },
] as const

const TRUST_CHIPS = ['deals', 'trusted', 'islandwide'] as const

const chipClass =
  'inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border/80 bg-card px-3.5 py-1.5 text-sm font-medium text-foreground/85 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-primary-soft hover:text-primary dark:bg-secondary'

export function HomePage() {
  const { t } = useI18n()
  const router = useRouter()
  const [search, setSearch] = useState('')

  const { offers, loading, error, refetch } = usePagedOffers({}, { pageSize: 12 })
  const allCategories = useCategories()
  const { banks } = useReferenceData()

  const live = useMemo(() => offers.filter((o) => !isExpired(o.valid_to)), [offers])
  const latest = useMemo(() => live.slice(0, 8), [live])
  const categories = useMemo(() => allCategories.slice(0, 8), [allCategories])

  const bankRows = useMemo(() => {
    const byCode = new Map(
      banks.map((b) => [(b.code ?? b.name).toLowerCase(), b] as const)
    )
    return BANKS.map((b) => {
      const api = byCode.get(b.code)
      return {
        ...b,
        count: api?.activeOfferCount,
        logoSrc: resolveBankLogoSrc(b.code, api?.logo_url ?? api?.logoUrl),
      }
    })
  }, [banks])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const q = search.trim()
    if (q) router.push(`/explore?search=${encodeURIComponent(q)}`)
  }

  return (
    <div className="pb-4 sm:pb-8">
      <SeasonalOverlay />
      <h1 className="sr-only">{t('app.tagline')}</h1>

      {/*
        Typographic hero (Themu style): oversized display headline with a gold
        marker highlight, a big search pill and floating sticker badges. The
        admin-driven carousel follows as the featured band.
      */}
      <section className="container-page relative pt-8 sm:pt-12 lg:pt-16">
        {/*
          Decorative cluster on the right — a floating mock offer card with the
          sticker badges anchored around it, so the hero reads as a composed
          scene instead of lone badges in empty space. Pure garnish; hidden on
          small screens.
        */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden lg:block">
          <div className="sticker-float absolute top-24 right-[8%] w-64 [--sticker-rot:4deg]">
            <div className="sticker-shadow overflow-hidden rounded-3xl border border-border/70 bg-card">
              <div className="relative h-36 bg-gradient-to-br from-primary-fill via-[#d81b3a] to-[#e85d04]">
                <div className="absolute inset-0 text-white opacity-15 [background-image:radial-gradient(currentColor_1px,transparent_1px)] [background-size:18px_18px]" />
                <span className="absolute top-3 left-3 -rotate-6 rounded-full bg-accent px-3 py-1 text-xs font-black tracking-wide text-accent-foreground uppercase">
                  25% off
                </span>
                <Sparkles className="absolute right-3 bottom-3 size-6 text-accent/80" />
              </div>
              <div className="space-y-2.5 p-4">
                <div className="flex items-center gap-2.5">
                  <span className="bank-tone bank-tone-0 flex size-8 items-center justify-center rounded-lg text-xs font-black">
                    CB
                  </span>
                  <span className="h-3 w-24 rounded-full bg-muted" />
                </div>
                <span className="block h-3 w-full rounded-full bg-muted" />
                <span className="block h-3 w-2/3 rounded-full bg-muted" />
              </div>
            </div>
          </div>
          <div className="sticker-float absolute top-14 right-[4%] [--sticker-rot:-5deg] [animation-delay:1.2s]">
            <span className="sticker-shadow inline-flex items-center gap-2 rounded-full border-2 border-white/70 bg-accent px-5 py-2.5 font-display text-sm font-black tracking-wide text-accent-foreground uppercase">
              <Sparkles className="size-4" />
              {t('home.hero.badge')}
            </span>
          </div>
          <div className="sticker-float absolute top-56 right-[21%] [--sticker-rot:-7deg] [animation-delay:2.1s]">
            <span className="sticker-shadow inline-flex items-center gap-2 rounded-full border-2 border-dashed border-primary/45 bg-card px-4 py-2 text-xs font-bold tracking-wide text-primary uppercase">
              <Percent className="size-3.5" />
              {t('home.hero.limited')}
            </span>
          </div>
        </div>

        <div className="max-w-4xl">
          <p className="eyebrow-label">
            <Sparkles className="size-3.5 text-accent" aria-hidden="true" />
            {t('home.eyebrow')}
          </p>
          {/* Two deliberate lines: the highlighted phrase stays whole, so the
              marker behind it never breaks across a wrap. */}
          <h2 className="font-display mt-4 text-[2.55rem] leading-[1.08] font-extrabold tracking-tight sm:text-6xl">
            {t('home.headline.a')}
            <span className="highlight-marker mt-2 block w-fit rounded-[0.16em]">
              {t('home.headline.b')}
            </span>
          </h2>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-pretty text-muted-foreground sm:text-lg">
            {t('home.hero.ctaHint')}
          </p>
        </div>

        <form
          onSubmit={handleSearch}
          role="search"
          aria-label={t('search.placeholder')}
          className="mt-8 flex max-w-3xl flex-col gap-2 sm:flex-row sm:items-center sm:rounded-full sm:border sm:border-border/80 sm:bg-card sm:p-2 sm:shadow-card sm:focus-within:border-primary/40 sm:focus-within:shadow-elevated"
        >
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-4 size-4.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('search.placeholder')}
              className="h-13 rounded-full bg-surface pl-11 text-base shadow-card sm:border-transparent sm:bg-transparent sm:text-base sm:shadow-none dark:bg-secondary sm:dark:bg-transparent"
              aria-label={t('search.placeholder')}
            />
          </div>
          <Button type="submit" variant="accent" className="h-13 rounded-full px-8 text-base font-bold sm:h-12">
            {t('search.button')}
          </Button>
        </form>

        <div className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          <Link
            href="/nearby"
            className={cn(chipClass, 'border-primary/25 bg-primary-soft font-semibold text-primary hover:border-primary/40 hover:bg-primary-soft dark:bg-primary-soft/60 dark:text-primary dark:hover:bg-primary-soft')}
          >
            <MapPin className="size-4" aria-hidden="true" />
            {t('home.nearbyCta')}
          </Link>
          <span className="sr-only">{t('home.categories')}</span>
          {categories.map((c) => (
            <Link key={c} href={`/categories/${slugify(c)}`} className={chipClass}>
              {c}
            </Link>
          ))}
        </div>

        <ul className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium text-muted-foreground">
          {TRUST_CHIPS.map((chip) => (
            <li key={chip} className="inline-flex items-center gap-1.5">
              <Check className="size-4 text-accent" aria-hidden="true" strokeWidth={3} />
              {t(`home.hero.chip.${chip}`)}
            </li>
          ))}
        </ul>
      </section>

      {/* Marquee band: the ten tracked banks scroll edge to edge, alternating
          solid and outlined type — the Themu signature strip. */}
      <section aria-hidden="true" className="relative mt-10 overflow-hidden py-3 sm:mt-14">
        <div className="-mx-4 -rotate-[1.2deg] bg-primary-fill py-3.5 shadow-elevated">
          <div className="marquee [--marquee-duration:48s]">
            <div className="marquee-track">
              {[0, 1].map((half) => (
                <div key={half} className="flex items-center gap-10 pr-10">
                  {BANKS.map((b, i) => (
                    <span key={b.code} className="flex items-center gap-10">
                      <span
                        className={cn(
                          'font-display text-lg font-extrabold tracking-wide whitespace-nowrap uppercase',
                          i % 2 === 1 ? 'text-outline-cream' : 'text-[#fffaf7]'
                        )}
                      >
                        {b.name}
                      </span>
                      <span className="text-xl leading-none text-accent">✦</span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Featured campaigns (admin banners + featured offers). */}
      <section className="container-page mt-8 sm:mt-10">
        <HeroCarousel placement="homepage-hero" />
      </section>

      <section aria-labelledby="banks-heading" className="container-page mt-14 space-y-4 sm:mt-20 sm:space-y-5">
        <SectionHeader
          id="banks-heading"
          eyebrow={t('home.eyebrow')}
          title={t('bank.title')}
          actionLabel={t('common.viewAll')}
          actionHref="/explore"
        />
        <ul className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 md:grid-cols-3 lg:grid-cols-5">
          {bankRows.map((b) => {
            const hasOffers = b.count === undefined || b.count > 0
            const body = (
              <>
                <span className="flex size-10 items-center justify-center overflow-hidden rounded-xl bg-card shadow-xs ring-1 ring-border/70">
                  {b.logoSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={b.logoSrc} alt="" className="h-7 w-9 object-contain" />
                  ) : (
                    <BankMonogram bankName={b.code} className="h-auto min-w-0 rounded-none bg-transparent text-foreground" />
                  )}
                </span>
                <span className="block text-sm leading-snug font-bold text-foreground">{b.name}</span>
                <span className="text-xs text-muted-foreground">
                  {b.count === undefined
                    ? ' '
                    : b.count > 0
                      ? t('bank.activeOffers', { count: b.count })
                      : t('bank.noActive')}
                </span>
              </>
            )
            return (
              <li key={b.code} className={cn('w-[10.5rem] shrink-0 sm:w-auto', `bank-tone-${bankTone(b.code)}`)}>
                {hasOffers ? (
                  <Link
                    href={`/banks/${b.code}`}
                    className="bank-tint group relative flex h-full flex-col gap-2.5 overflow-hidden rounded-2xl border border-border/80 bg-card p-4 shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-elevated"
                  >
                    {body}
                    <ArrowUpRight
                      className="absolute top-3 right-3 size-4 text-primary opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                      aria-hidden="true"
                    />
                  </Link>
                ) : (
                  <div className="flex h-full flex-col gap-2.5 rounded-2xl border border-dashed border-border bg-surface/50 p-4 opacity-80">
                    {body}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </section>

      <section aria-label={t('home.latest')} className="container-page mt-14 sm:mt-20">
        <OfferSection
          eyebrow={t('home.latestEyebrow')}
          title={t('home.latest')}
          offers={latest}
          loading={loading}
          error={error}
          onRetry={refetch}
          emptyTitle={t('search.noResults')}
          emptyHint={t('search.noResultsHint')}
          viewAll={t('common.viewAll')}
          href="/explore"
        />
      </section>

      {/* How-to-read-an-offer guide, numbered like magazine steps. */}
      <section aria-labelledby="guide-heading" className="container-page mt-14 sm:mt-20">
        <div className="space-y-5">
          <SectionHeader id="guide-heading" eyebrow={t('home.guideEyebrow')} title={t('home.guide.title')} />
          <dl className="grid gap-4 sm:grid-cols-3 sm:gap-5">
            {GUIDE.map(({ key, icon: Icon, tone }, i) => (
              <div
                key={key}
                className="surface-panel group relative flex h-full flex-col gap-3 p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-elevated"
              >
                <span
                  aria-hidden="true"
                  className="font-display text-outline-brand pointer-events-none absolute top-4 right-6 text-[3.75rem] leading-none font-black select-none"
                >
                  0{i + 1}
                </span>
                <dt className="flex items-center gap-3">
                  <span
                    className={cn(
                      'bank-tone inline-flex size-12 shrink-0 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-6',
                      tone
                    )}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="font-display text-base font-bold tracking-tight text-foreground">
                    {t(`home.guide.${key}.title`)}
                  </span>
                </dt>
                <dd className="text-sm leading-relaxed text-pretty text-muted-foreground">
                  {t(`home.guide.${key}.body`)}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="container-page mt-14 sm:mt-20">
        <div className="relative overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-primary-fill via-[#d81b3a] to-[#e85d04] p-6 text-white shadow-elevated sm:p-10 sm:rounded-[2rem]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-16 size-80 rounded-full bg-accent/30 blur-3xl"
          />
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl space-y-2">
              <p className="eyebrow-label text-white/80">
                <MapPin className="size-3.5 text-accent" aria-hidden="true" />
                {t('nav.nearby')}
              </p>
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-balance sm:text-3xl">
                {t('nearby.permissionTitle')}
              </h2>
              <p className="text-sm leading-relaxed text-white/90 sm:text-base">{t('nearby.permissionHint')}</p>
            </div>
            <Button asChild size="lg" variant="accent" className="shrink-0 font-bold">
              <Link href="/nearby">
                {t('home.nearbyCta')}
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}

function OfferSection({
  eyebrow,
  title,
  offers,
  loading,
  error,
  onRetry,
  emptyTitle,
  emptyHint,
  viewAll,
  href,
}: {
  eyebrow?: string
  title: string
  offers: Parameters<typeof OfferCard>[0]['offer'][]
  loading: boolean
  error: Error | null
  onRetry: () => void
  emptyTitle: string
  emptyHint: string
  viewAll: string
  href: string
}) {
  return (
    <div className="space-y-5">
      <SectionHeader eyebrow={eyebrow} title={title} actionLabel={viewAll} actionHref={href} />
      {loading && offers.length === 0 ? (
        <OfferGridSkeleton count={8} className="lg:grid-cols-4" />
      ) : error ? (
        <ErrorState onRetry={onRetry} />
      ) : offers.length === 0 ? (
        <EmptyState title={emptyTitle} hint={emptyHint} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {offers.map((offer) => (
            <OfferCard key={offer.id} offer={offer} />
          ))}
        </div>
      )}
    </div>
  )
}
