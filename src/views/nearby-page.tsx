'use client'

import { MapPin, List, Map as MapIcon, Crosshair, Navigation } from 'lucide-react'
import { useState, useEffect, Suspense } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'

import { Button } from '@/components/ui/button'
import { OfferListSkeleton } from '@/components/shared/skeletons'
import { ErrorState } from '@/components/shared/error-state'
import { EmptyState } from '@/components/shared/empty-state'
import { OfferEntityBadge } from '@/components/shared/offer-entity-badge'
import { DiscountLabel } from '@/components/shared/discount-badge'
import { SearchInput } from '@/components/shared/search-input'
import { PageHeader } from '@/components/shared/page-header'
import { useI18n } from '@/i18n'
import { useLocation } from '@/hooks/use-location'
import { fetchNearbyOffers } from '@/services/api/offers'
import {
  cleanLocationText,
  getDisplayTitle,
  formatDistance,
  getAreaOnlyLabel,
  getMerchantName,
  hasConfirmedBranch,
} from '@/lib/offers'
import { cn } from '@/lib/utils'
import type { Offer } from '@/types'

const OfferMap = dynamic(() => import('@/components/shared/offer-map').then((m) => m.OfferMap), {
  ssr: false,
})

const PRESET_CITIES = [
  { name: 'Colombo', lat: 6.9271, lng: 79.8612 },
  { name: 'Kandy', lat: 7.2906, lng: 80.6337 },
  { name: 'Galle', lat: 6.0535, lng: 80.221 },
  { name: 'Negombo', lat: 7.2008, lng: 79.8737 },
  { name: 'Kurunegala', lat: 7.4863, lng: 80.3623 },
]

const RADIUS_OPTIONS = [5, 10, 25, 50]

export function NearbyPage() {
  const { t } = useI18n()
  const { permission, location: gpsLocation, requestLocation } = useLocation()

  const [selectedCity, setSelectedCity] = useState(PRESET_CITIES[0])
  const [useGps, setUseGps] = useState(false)
  const [radius, setRadius] = useState<number>(25)
  const [view, setView] = useState<'list' | 'map'>('list')
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null)
  const [searchFilter, setSearchFilter] = useState('')
  const [nonce, setNonce] = useState(0)

  const [offers, setOffers] = useState<Offer[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const gpsActive = useGps && !!gpsLocation
  const activeLocation = gpsActive ? gpsLocation : { lat: selectedCity.lat, lng: selectedCity.lng }
  const place = gpsActive ? t('nearby.yourLocation') : selectedCity.name
  const { lat, lng } = activeLocation
  const pinned = offers.filter((o) => hasConfirmedBranch(o)).length

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)

    // Coordinates are sent to the API only to compute distances; nothing is stored client-side.
    fetchNearbyOffers(
      { lat, lng, radius, search: searchFilter.trim() || undefined, limit: 100 },
      controller.signal
    )
      .then((data) => {
        // Confirmed branches nearest-first; area-only offers last (their distance is to a town centre).
        const rank = (o: Offer) =>
          hasConfirmedBranch(o) ? (o.distance_km ?? Number.MAX_VALUE / 2) : Number.MAX_VALUE
        setOffers([...data].sort((a, b) => rank(a) - rank(b)))
        setLoading(false)
      })
      .catch((err: Error) => {
        if (controller.signal.aborted) return
        setError(err)
        setLoading(false)
      })

    return () => controller.abort()
  }, [lat, lng, radius, searchFilter, nonce])

  const handleUseGps = () => {
    setUseGps(true)
    requestLocation()
  }

  const results = loading ? (
    <OfferListSkeleton />
  ) : error ? (
    <ErrorState onRetry={() => setNonce((n) => n + 1)} />
  ) : offers.length === 0 ? (
    <EmptyState title={t('nearby.noNearby')} hint={t('nearby.emptyHint')} />
  ) : null

  const count = (
    <p className="text-sm text-muted-foreground" aria-live="polite">
      <span className="font-semibold text-foreground">{t('nearby.found', { count: offers.length, radius })}</span>
    </p>
  )

  return (
    <div className="container-page space-y-6 py-6 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-500 lg:py-8">
      <PageHeader
        eyebrow={t('home.eyebrow')}
        title={t('nearby.title')}
        subtitle={t('nearby.subtitle', { place })}
        actions={
          <div
            className="flex gap-1 rounded-full border border-border/80 bg-card p-1 shadow-xs"
            role="group"
            aria-label={t('nearby.title')}
          >
            {(['list', 'map'] as const).map((v) => (
              <Button
                key={v}
                variant={view === v ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setView(v)}
                aria-pressed={view === v}
                className="h-9 gap-1.5"
              >
                {v === 'list' ? (
                  <List className="size-3.5" aria-hidden="true" />
                ) : (
                  <MapIcon className="size-3.5" aria-hidden="true" />
                )}
                {t(v === 'list' ? 'nearby.viewList' : 'nearby.viewMap')}
              </Button>
            ))}
          </div>
        }
      />

      <section aria-label={t('nearby.title')} className="surface-panel space-y-4 p-4 sm:p-5">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={gpsActive ? 'default' : 'outline'}
              size="sm"
              onClick={handleUseGps}
              aria-pressed={gpsActive}
              className="gap-1.5"
            >
              <Crosshair className="size-3.5" aria-hidden="true" />
              {permission === 'requesting' ? t('nearby.requesting') : t('nearby.gps')}
            </Button>
            <span className="text-xs text-muted-foreground">{t('nearby.or')}</span>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('nearby.or')}>
              {PRESET_CITIES.map((city) => {
                const active = !gpsActive && selectedCity.name === city.name
                return (
                  <Button
                    key={city.name}
                    variant={active ? 'default' : 'outline'}
                    size="sm"
                    aria-pressed={active}
                    onClick={() => {
                      setUseGps(false)
                      setSelectedCity(city)
                    }}
                    className={cn('h-9', !active && 'bg-transparent shadow-none')}
                  >
                    {city.name}
                  </Button>
                )
              })}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t('nearby.radius')}</span>
            <div
              className="flex gap-1 rounded-full border border-border/80 bg-surface p-1 dark:bg-secondary"
              role="group"
              aria-label={t('nearby.radius')}
            >
              {RADIUS_OPTIONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={radius === r}
                  onClick={() => setRadius(r)}
                  className={cn(
                    'h-8 cursor-pointer rounded-full px-3 text-xs font-semibold tabular-nums transition-all duration-200',
                    radius === r
                      ? 'bg-card text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {r} km
                </button>
              ))}
            </div>
          </div>
        </div>

        {useGps && permission === 'denied' && (
          <p role="alert" className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {t('nearby.denied')}
          </p>
        )}
        {useGps && permission === 'unavailable' && (
          <p role="alert" className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {t('nearby.unavailable')}
          </p>
        )}

        <div role="search">
          <SearchInput
            value={searchFilter}
            onChange={setSearchFilter}
            placeholder={t('nearby.filterPlaceholder')}
            ariaLabel={t('nearby.filterPlaceholder')}
          />
        </div>
        <p className="text-xs text-pretty text-muted-foreground">{t('nearby.permissionHint')}</p>
      </section>

      {results ? (
        results
      ) : view === 'map' ? (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
          <div className="order-2 min-w-0 space-y-3 lg:order-1 lg:max-h-[40rem] lg:overflow-y-auto lg:pr-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {count}
              <p className="text-sm text-muted-foreground" aria-live="polite">
                <span className="font-semibold text-foreground">{t('nearby.mapCount', { count: pinned })}</span>
              </p>
            </div>
            <ul className="space-y-3">
              {offers.map((offer) => (
                <li key={offer.id}>
                  <NearbyOfferRow
                    offer={offer}
                    selected={selectedOfferId === offer.id}
                    onShowOnMap={
                      hasConfirmedBranch(offer)
                        ? () => setSelectedOfferId(offer.id)
                        : undefined
                    }
                  />
                </li>
              ))}
            </ul>
            <p className="pt-1 text-xs text-pretty text-muted-foreground">{t('nearby.approxNote')}</p>
          </div>
          <div className="order-1 h-80 min-w-0 overflow-hidden rounded-[1.375rem] border border-border/70 shadow-card lg:order-2 lg:h-[40rem]">
            <Suspense
              fallback={
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  {t('common.loading')}
                </div>
              }
            >
              <OfferMap
                offers={offers}
                userLocation={activeLocation}
                className="h-full w-full"
                selectedOfferId={selectedOfferId}
                onSelectOffer={setSelectedOfferId}
              />
            </Suspense>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {count}
          <ul className="space-y-3">
            {offers.map((offer) => (
              <li key={offer.id}>
                <NearbyOfferRow offer={offer} />
              </li>
            ))}
          </ul>
          <p className="pt-2 text-xs text-pretty text-muted-foreground">{t('nearby.approxNote')}</p>
        </div>
      )}
    </div>
  )
}

function NearbyOfferRow({
  offer,
  selected = false,
  onShowOnMap,
}: {
  offer: Offer
  selected?: boolean
  onShowOnMap?: () => void
}) {
  const { t } = useI18n()
  const merchant = getMerchantName(offer)
  const branch = offer.matched_branch_name || offer.geo_locations?.[0]?.name
  const address =
    offer.matched_branch_address || offer.geo_locations?.[0]?.address || offer.merchant_location
  const areaOnly = getAreaOnlyLabel(offer)
  // A distance to a town centre is not a distance to a branch.
  const hasDistance =
    offer.distance_km !== undefined && offer.distance_km !== null && hasConfirmedBranch(offer)

  return (
    <article
      data-selected={selected ? 'true' : undefined}
      className={cn(
        'grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 rounded-2xl border border-border/80 bg-card p-4 shadow-card transition-all duration-300',
        selected
          ? 'border-primary ring-2 ring-primary/20'
          : 'hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-elevated'
      )}
    >
      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h3 className="min-w-0 font-display text-base font-bold">{merchant}</h3>
          <OfferEntityBadge offer={offer} />
        </div>
        <p className="line-clamp-2 text-sm text-muted-foreground">{getDisplayTitle(offer)}</p>
        {areaOnly ? (
          <p className="flex items-start gap-1 text-xs text-muted-foreground">
            <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <span className="min-w-0 break-words">
              {t('location.areaOnly', { area: areaOnly })}
              {' · '}
              {t('nearby.notOnMap')}
            </span>
          </p>
        ) : (branch || address) && (
          <p className="flex items-start gap-1 text-xs text-muted-foreground">
            <MapPin className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
            <span className="min-w-0 break-words">
              {[branch, address && cleanLocationText(address)].filter(Boolean).join(' · ')}
            </span>
          </p>
        )}
        <DiscountLabel offer={offer} variant="text" className="pt-1 text-lg" />
      </div>

      <div className="flex flex-col items-end gap-2">
        {hasDistance && (
          <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-1 text-xs font-bold text-primary">
            <Navigation className="size-3" aria-hidden="true" />
            {formatDistance(offer.distance_km as number)}
          </span>
        )}
        {onShowOnMap && (
          <Button
            variant={selected ? 'default' : 'outline'}
            size="sm"
            onClick={onShowOnMap}
            aria-pressed={selected}
            className="h-8"
          >
            {t('nearby.showOnMap')}
          </Button>
        )}
        <Button variant="ghost" size="sm" asChild className="h-8 text-primary hover:bg-primary-soft hover:text-primary">
          <Link href={`/offers/${offer.id}`}>{t('offer.viewOffer')}</Link>
        </Button>
      </div>
    </article>
  )
}
