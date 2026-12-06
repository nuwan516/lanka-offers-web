'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, MapPin, Search } from 'lucide-react'
import { useMemo, useState } from 'react'


import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { OfferCard } from '@/features/offers'
import { OfferGridSkeleton } from '@/components/shared/skeletons'
import { ErrorState } from '@/components/shared/error-state'
import { HeroCarousel } from '@/components/engagement/hero-carousel'
import { SeasonalOverlay } from '@/components/engagement/seasonal-overlay'
import { useI18n } from '@/i18n'
import { useCategories } from '@/hooks/use-categories'
import { usePagedOffers } from '@/hooks/use-paged-offers'
import { useReferenceData } from '@/hooks/use-reference-data'
import { BANKS, resolveBankLogoSrc } from '@/lib/banks'
import { isExpired } from '@/lib/offers'
import { slugify } from '@/lib/slugs'
import { cn } from '@/lib/utils'

export function HomePage() {
  const { t } = useI18n()
  const router = useRouter()
  const [search, setSearch] = useState('')

  const { offers, loading, error, refetch } = usePagedOffers({}, { pageSize: 12 })
  const allCategories = useCategories()
  const { banks } = useReferenceData()

  const live = useMemo(() => offers.filter((o) => !isExpired(o.valid_to)), [offers])
  const latest = useMemo(() => live.slice(0, 8), [live])
  const categories = useMemo(() => allCategories.slice(0, 10), [allCategories])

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
    <div className="space-y-10 pb-4 sm:space-y-12 sm:pb-8">
      <SeasonalOverlay />
      <h1 className="sr-only">{t('app.tagline')}</h1>

      <div className="mx-auto max-w-6xl px-4 pt-5 sm:pt-8">
        <HeroCarousel placement="homepage-hero" />
      </div>

      <div className="mx-auto max-w-6xl space-y-10 px-4 sm:space-y-12">
        <section aria-label={t('search.placeholder')} className="space-y-4">
          <form onSubmit={handleSearch} role="search" className="flex max-w-2xl gap-2">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('search.placeholder')}
                className="h-12 rounded-full border-border/80 bg-card pl-10 text-base shadow-card"
                aria-label={t('search.placeholder')}
              />
            </div>
            <Button type="submit" variant="accent" className="h-12 rounded-full px-6 font-bold">
              {t('search.button')}
            </Button>
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              asChild
              className="rounded-full border-primary/25 bg-card text-primary hover:bg-primary-soft"
            >
              <Link href="/nearby">
                <MapPin className="size-4" aria-hidden="true" />
                {t('home.nearbyCta')}
              </Link>
            </Button>
            {categories.slice(0, 6).map((c) => (
              <Link
                key={c}
                href={`/categories/${slugify(c)}`}
                className="rounded-full border border-border/80 bg-card px-3 py-1.5 text-sm font-medium text-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:bg-primary-soft hover:text-primary"
              >
                {c}
              </Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="banks-heading" className="space-y-4">
          <div className="flex items-end justify-between gap-3">
            <h2 id="banks-heading" className="font-display text-xl font-bold tracking-tight">
              {t('bank.title')}
            </h2>
            <Button variant="ghost" size="sm" asChild className="text-primary hover:bg-primary-soft">
              <Link href="/explore">
                {t('common.viewAll')}
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </div>
          <ul className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 md:grid-cols-3 lg:grid-cols-5">
            {bankRows.map((b) => {
              const hasOffers = b.count === undefined || b.count > 0
              const body = (
                <>
                  <BankHomeMark short={b.short} logoSrc={b.logoSrc} />
                  <span className="mt-2.5 block text-sm font-semibold leading-snug text-foreground">{b.name}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {b.count === undefined
                      ? ' '
                      : b.count > 0
                        ? t('bank.activeOffers', { count: b.count })
                        : t('bank.noActive')}
                  </span>
                </>
              )
              return (
                <li key={b.code} className="w-[9.5rem] shrink-0 sm:w-auto">
                  {hasOffers ? (
                    <Link
                      href={`/banks/${b.code}`}
                      className="block h-full rounded-2xl border border-border/80 bg-card p-3.5 shadow-card transition-all hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-elevated"
                    >
                      {body}
                    </Link>
                  ) : (
                    <div className={cn('h-full rounded-2xl border border-dashed bg-surface p-3.5')}>{body}</div>
                  )}
                </li>
              )
            })}
          </ul>
        </section>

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

        <section
          aria-labelledby="guide-heading"
          className="space-y-5 rounded-[1.5rem] border border-border/80 bg-card p-5 shadow-card sm:p-7"
        >
          <h2 id="guide-heading" className="font-display text-xl font-bold tracking-tight">
            {t('home.guide.title')}
          </h2>
          <dl className="grid gap-5 sm:grid-cols-3">
            {(['upTo', 'cards', 'dates'] as const).map((k) => (
              <div key={k} className="space-y-1.5 rounded-2xl bg-surface/80 p-4">
                <dt className="text-sm font-bold text-primary">{t(`home.guide.${k}.title`)}</dt>
                <dd className="text-sm leading-6 text-pretty text-muted-foreground">
                  {t(`home.guide.${k}.body`)}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </div>
  )
}

interface OfferSectionProps {
  title: string
  offers: Parameters<typeof OfferCard>[0]['offer'][]
  loading: boolean
  error: Error | null
  onRetry: () => void
  emptyTitle: string
  emptyHint: string
  viewAll: string
  href: string
}

function BankHomeMark({ short, logoSrc }: { short: string; logoSrc: string | null }) {
  const [broken, setBroken] = useState(false)
  if (logoSrc && !broken) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={logoSrc}
        alt=""
        aria-hidden="true"
        className="h-8 w-11 rounded-lg object-contain bg-card"
        onError={() => setBroken(true)}
      />
    )
  }
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-8 min-w-11 items-center justify-center rounded-lg bg-primary-soft px-2 text-xs font-bold tracking-wide text-primary"
    >
      {short}
    </span>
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
}: OfferSectionProps) {
  return (
    <section aria-label={title} className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-xl font-bold tracking-tight">{title}</h2>
        <Button variant="ghost" size="sm" asChild className="text-primary hover:bg-primary-soft hover:text-primary">
          <Link href={href}>
            {viewAll}
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </Button>
      </div>
      {loading && offers.length === 0 ? (
        <OfferGridSkeleton count={8} className="lg:grid-cols-4" />
      ) : error ? (
        <ErrorState onRetry={onRetry} />
      ) : offers.length === 0 ? (
        <ErrorState title={emptyTitle} hint={emptyHint} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {offers.map((offer) => (
            <OfferCard key={offer.id} offer={offer} />
          ))}
        </div>
      )}
    </section>
  )
}
