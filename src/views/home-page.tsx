'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, MapPin, Search } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { OfferCard } from '@/features/offers'
import { OfferGridSkeleton } from '@/components/shared/skeletons'
import { EmptyState } from '@/components/shared/empty-state'
import { ErrorState } from '@/components/shared/error-state'
import { HeroCarousel } from '@/components/engagement/hero-carousel'
import { SeasonalOverlay } from '@/components/engagement/seasonal-overlay'
import { MerchantShelf } from '@/components/discovery/merchant-tile'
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

const GUIDE = ['upTo', 'cards', 'dates'] as const

const chipClass =
  'inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border bg-card px-3 py-2 text-sm font-medium text-foreground/85 transition-colors duration-200 hover:border-foreground/30 hover:text-foreground dark:bg-secondary'

export function HomePage() {
  const { t } = useI18n()
  const router = useRouter()
  const [search, setSearch] = useState('')

  const { offers, loading, error, refetch } = usePagedOffers({}, { pageSize: 12 })
  const allCategories = useCategories()
  const { banks, merchants } = useReferenceData()
  const popular = useMemo(
    () => [...merchants].sort((a, b) => (b.offer_count ?? 0) - (a.offer_count ?? 0)).slice(0, 8),
    [merchants]
  )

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

      <section className="container-page pt-5 sm:pt-8">
        <HeroCarousel placement="homepage-hero" />
      </section>

      <section aria-label={t('search.placeholder')} className="container-page mt-6 sm:mt-8">
        <form
          onSubmit={handleSearch}
          role="search"
          className="flex gap-2"
        >
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('search.placeholder')}
              className="h-12 pl-10 text-base dark:bg-secondary"
              aria-label={t('search.placeholder')}
            />
          </div>
          <Button type="submit" variant="accent" size="lg" className="px-4 font-bold sm:px-8">
            <Search className="size-5 sm:hidden" aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">{t('search.button')}</span>
          </Button>
        </form>

        <div className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          <Link
            href="/nearby"
            className={cn(chipClass, 'font-semibold text-primary hover:text-primary')}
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
      </section>

      <section aria-labelledby="banks-heading" className="container-page mt-12 space-y-4 sm:mt-16 sm:space-y-5">
        <SectionHeader
          id="banks-heading"
          title={t('bank.title')}
          actionLabel={t('common.viewAll')}
          actionHref="/explore"
        />
        <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border lg:grid-cols-5">
          {bankRows.map((b) => {
            const hasOffers = b.count === undefined || b.count > 0
            const body = (
              <>
                <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-white">
                  {b.logoSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={b.logoSrc} alt="" className="h-7 w-9 object-contain" />
                  ) : (
                    <BankMonogram bankName={b.code} className="h-auto min-w-0 rounded-none bg-transparent text-foreground" />
                  )}
                </span>
                <span className="min-w-0 space-y-0.5">
                  <span className="block text-sm leading-snug font-bold text-foreground">{b.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {b.count === undefined
                      ? ' '
                      : b.count > 0
                        ? t('bank.activeOffers', { count: b.count })
                        : t('bank.noActive')}
                  </span>
                </span>
              </>
            )
            return (
              <li key={b.code} className={cn('bg-card', `bank-tone-${bankTone(b.code)}`)}>
                {hasOffers ? (
                  <Link
                    href={`/banks/${b.code}`}
                    className="flex h-full items-center gap-3 p-3 transition-colors duration-200 hover:bg-surface sm:p-4"
                  >
                    {body}
                  </Link>
                ) : (
                  <div className="flex h-full items-center gap-3 p-3 opacity-60 sm:p-4">
                    {body}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </section>

      <section aria-label={t('home.latest')} className="container-page mt-12 sm:mt-16">
        <OfferSection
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

      {popular.length > 0 ? (
        <section aria-labelledby="merchants-heading" className="container-page mt-12 space-y-5 sm:mt-16">
          <SectionHeader
            id="merchants-heading"
            title={t('nav.merchants')}
            actionLabel={t('common.viewAll')}
            actionHref="/merchants"
          />
          <MerchantShelf merchants={popular} />
        </section>
      ) : null}

      <section aria-labelledby="guide-heading" className="container-page mt-12 sm:mt-16">
        <div className="space-y-5">
          <SectionHeader
            id="guide-heading"
            title={t('home.guide.title')}
          />
          <dl className="grid gap-x-10 gap-y-5 border-t border-border pt-5 sm:grid-cols-3">
            {GUIDE.map((key) => (
              <div key={key} className="space-y-1.5">
                <dt className="font-display text-base font-bold text-foreground">{t(`home.guide.${key}.title`)}</dt>
                <dd className="text-sm leading-relaxed text-pretty text-muted-foreground">
                  {t(`home.guide.${key}.body`)}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="container-page mt-12 sm:mt-16">
        <div className="rounded-2xl bg-primary-fill p-6 text-white sm:p-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl space-y-2">
              <h2 className="font-display text-2xl font-bold tracking-tight text-balance sm:text-3xl">
                {t('nearby.permissionTitle')}
              </h2>
              <p className="text-sm leading-relaxed text-white/90 sm:text-base">{t('nearby.permissionHint')}</p>
            </div>
            <Button asChild size="lg" variant="accent" className="shrink-0 font-bold">
              <Link href="/nearby">
                {t('home.nearbyCta')}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}

function OfferSection({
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
      <SectionHeader title={title} actionLabel={viewAll} actionHref={href} />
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
