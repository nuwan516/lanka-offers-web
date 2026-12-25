'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowUpRight, Calendar, CreditCard, MapPin, Percent, Search } from 'lucide-react'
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

      <section className="container-page pt-5 sm:pt-8">
        <HeroCarousel placement="homepage-hero" />
      </section>

      <section aria-label={t('search.placeholder')} className="container-page mt-6 sm:mt-8">
        <form
          onSubmit={handleSearch}
          role="search"
          className="mx-auto flex max-w-3xl flex-col gap-2 sm:flex-row sm:items-center sm:rounded-full sm:border sm:border-border/80 sm:bg-card sm:p-1.5 sm:shadow-card sm:focus-within:border-primary/40 sm:focus-within:shadow-elevated"
        >
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('search.placeholder')}
              className="h-12 rounded-full bg-surface pl-10 text-base shadow-card sm:border-transparent sm:bg-transparent sm:text-sm sm:shadow-none dark:bg-secondary sm:dark:bg-transparent"
              aria-label={t('search.placeholder')}
            />
          </div>
          <Button type="submit" variant="accent" className="h-12 rounded-full px-7 text-base font-bold sm:h-11 sm:text-sm">
            {t('search.button')}
          </Button>
        </form>

        <div className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0">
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
      </section>

      <section aria-labelledby="banks-heading" className="container-page mt-12 space-y-4 sm:mt-16 sm:space-y-5">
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

      <section aria-labelledby="guide-heading" className="container-page mt-12 sm:mt-16">
        <div className="space-y-5">
          <SectionHeader
            id="guide-heading"
            title={t('home.guide.title')}
            className="[&_h2]:sm:text-2xl lg:[&_h2]:sm:text-3xl"
          />
          <dl className="grid gap-4 sm:grid-cols-3">
            {GUIDE.map(({ key, icon: Icon, tone }) => (
              <div
                key={key}
                className="surface-panel flex h-full flex-col gap-3 p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-elevated"
              >
                <dt className="flex items-center gap-3">
                  <span className={cn('bank-tone inline-flex size-11 shrink-0 items-center justify-center rounded-2xl', tone)}>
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

      <section className="container-page mt-12 sm:mt-16">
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
