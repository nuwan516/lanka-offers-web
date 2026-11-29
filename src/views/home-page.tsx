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
import { PromoBanner } from '@/components/engagement/promo-banner'
import { useI18n } from '@/i18n'
import { useCategories } from '@/hooks/use-categories'
import { usePagedOffers } from '@/hooks/use-paged-offers'
import { useReferenceData } from '@/hooks/use-reference-data'
import { BANKS } from '@/lib/banks'
import { isExpired } from '@/lib/offers'
import { cn } from '@/lib/utils'

export function HomePage() {
  const { t } = useI18n()
  const router = useRouter()
  const [search, setSearch] = useState('')

  // Home only needs the newest few offers, so it fetches a single small page, not the whole catalogue.
  const { offers, loading, error, refetch } = usePagedOffers({}, { pageSize: 12 })
  const allCategories = useCategories()
  const { banks } = useReferenceData()

  const live = useMemo(() => offers.filter((o) => !isExpired(o.valid_to)), [offers])
  const latest = useMemo(() => live.slice(0, 8), [live])
  const categories = useMemo(() => allCategories.slice(0, 10), [allCategories])

  // The ten supported banks, with live counts from the API where available.
  const bankRows = useMemo(() => {
    const counts = new Map(banks.map((b) => [(b.code ?? b.name).toLowerCase(), b.activeOfferCount]))
    return BANKS.map((b) => ({ ...b, count: counts.get(b.code) }))
  }, [banks])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const q = search.trim()
    if (q) router.push(`/explore?search=${encodeURIComponent(q)}`)
  }

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-5 sm:space-y-12 sm:py-8 lg:py-10">
      <h1 className="sr-only">{t('app.tagline')}</h1>
      <PromoBanner placement="homepage-hero" />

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
              className="h-12 rounded-full border-border/80 bg-card pl-10 text-base shadow-sm"
              aria-label={t('search.placeholder')}
            />
          </div>
          <Button type="submit" className="h-12 rounded-full bg-primary-strong px-6 hover:bg-primary-strong/90">
            {t('search.button')}
          </Button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            asChild
            className="rounded-full border-primary/30 bg-card text-primary hover:bg-primary-soft"
          >
            <Link href="/nearby">
              <MapPin className="size-4" aria-hidden="true" />
              {t('home.nearbyCta')}
            </Link>
          </Button>
          {categories.slice(0, 6).map((c) => (
            <Link
              key={c}
              href={`/explore?category=${encodeURIComponent(c)}`}
              className="rounded-full border border-border/80 bg-card px-3 py-1.5 text-sm text-foreground shadow-sm transition-colors hover:border-primary/40 hover:bg-primary-soft hover:text-primary"
            >
              {c}
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="banks-heading" className="space-y-4">
        <h2 id="banks-heading" className="text-lg font-semibold tracking-tight">
          {t('bank.title')}
        </h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {bankRows.map((b) => {
            const hasOffers = b.count === undefined || b.count > 0
            const body = (
              <>
                <span className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="inline-flex h-6 min-w-9 items-center justify-center rounded-md bg-primary-soft px-1 text-[11px] font-semibold text-primary"
                  >
                    {b.short}
                  </span>
                </span>
                <span className="mt-2 block text-sm font-medium leading-snug text-foreground">{b.name}</span>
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
              <li key={b.code}>
                {hasOffers ? (
                  <Link
                    href={`/explore?bank=${b.code}`}
                    className="block h-full rounded-xl border border-border/80 bg-card p-3 shadow-card transition-colors hover:border-primary/40"
                  >
                    {body}
                  </Link>
                ) : (
                  <div className={cn('h-full rounded-xl border border-dashed bg-surface p-3')}>{body}</div>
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

      <section aria-labelledby="guide-heading" className="space-y-4 rounded-2xl border border-border/80 bg-surface p-5 sm:p-6">
        <h2 id="guide-heading" className="text-lg font-semibold tracking-tight">
          {t('home.guide.title')}
        </h2>
        <dl className="grid gap-5 sm:grid-cols-3">
          {(['upTo', 'cards', 'dates'] as const).map((k) => (
            <div key={k} className="space-y-1">
              <dt className="text-sm font-semibold">{t(`home.guide.${k}.title`)}</dt>
              <dd className="text-sm leading-6 text-pretty text-muted-foreground">{t(`home.guide.${k}.body`)}</dd>
            </div>
          ))}
        </dl>
      </section>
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
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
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
