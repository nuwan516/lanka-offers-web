'use client'

import { ChevronLeft, ChevronRight, Crosshair, List, Map as MapIcon, MapPin, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'

import { Button } from '@/components/ui/button'
import { OfferListSkeleton } from '@/components/shared/skeletons'
import { ErrorState } from '@/components/shared/error-state'
import { EmptyState } from '@/components/shared/empty-state'
import { DiscountLabel } from '@/components/shared/discount-badge'
import { SearchInput } from '@/components/shared/search-input'
import { PageHeader } from '@/components/shared/page-header'
import { OfferImage } from '@/features/offers'
import { useI18n } from '@/i18n'
import { getBankInfo } from '@/lib/banks'
import { groupByDistance } from '@/lib/distance-groups'
import { useLocation } from '@/hooks/use-location'
import { fetchNearbyOffers } from '@/services/api/offers'
import {
  cleanLocationText,
  formatDate,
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
  // The offers at the pressed pin, and which of them is shown.
  const [pick, setPick] = useState<{ ids: string[]; index: number; fromList?: boolean } | null>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<HTMLDivElement>(null)
  const [searchFilter, setSearchFilter] = useState('')
  const [nonce, setNonce] = useState(0)

  const [offers, setOffers] = useState<Offer[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const gpsActive = useGps && !!gpsLocation
  const activeLocation = gpsActive ? gpsLocation : { lat: selectedCity.lat, lng: selectedCity.lng }
  const place = gpsActive ? t('nearby.yourLocation') : selectedCity.name
  const { lat, lng } = activeLocation
  const groups = useMemo(() => groupByDistance(offers), [offers])
  const selectedId = pick ? pick.ids[pick.index] : null
  const selected = offers.find((o) => o.id === selectedId)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    setPick(null)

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

  // Phones show either the list or the map; opening the map brings all of it on screen.
  useEffect(() => {
    if (window.matchMedia('(min-width: 64rem)').matches) return
    if (view === 'map') mapRef.current?.scrollIntoView()
    else window.scrollTo({ top: 0 })
  }, [view])

  const handleUseGps = () => {
    setUseGps(true)
    requestLocation()
  }

  const select = (id: string) => {
    setPick({ ids: [id], index: 0, fromList: true })
    setView('map')
  }

  // Pressing a pin brings its row into view beside the map.
  const selectFromMap = (ids: string[]) => {
    setPick({ ids, index: 0 })
    revealRow(ids[0])
  }
  const step = (by: number) => {
    if (!pick) return
    const index = (pick.index + by + pick.ids.length) % pick.ids.length
    setPick({ ...pick, index })
    revealRow(pick.ids[index])
  }
  const revealRow = (id: string) =>
    listRef.current?.querySelector(`[data-offer="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })

  const groupTitle = (range: { from: number; to: number } | null) => {
    if (!range) return t('nearby.areaGroup')
    if (range.from === 0) return t('nearby.within', { km: range.to })
    if (range.to === Infinity) return t('nearby.beyond', { km: range.from })
    return t('nearby.between', range)
  }

  const chip = (active: boolean) =>
    cn(
      'h-9 shrink-0 cursor-pointer rounded-md border px-3 text-sm font-semibold whitespace-nowrap transition-colors',
      active
        ? 'border-primary-fill bg-primary-fill text-primary-fill-foreground'
        : 'border-border bg-card text-foreground/80 hover:border-primary/40 hover:text-foreground'
    )

  return (
    <div className="container-page space-y-5 py-6 lg:py-8">
      <PageHeader title={t('nearby.title')} subtitle={t('nearby.subtitle', { place })} />

      <section aria-label={t('nearby.title')} className="space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="no-scrollbar -mx-4 flex min-w-0 items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <button type="button" onClick={handleUseGps} aria-pressed={gpsActive} className={cn(chip(gpsActive), 'flex items-center gap-1.5')}>
              <Crosshair className="size-4" aria-hidden="true" />
              {permission === 'requesting' ? t('nearby.requesting') : t('nearby.gps')}
            </button>
            <div className="flex gap-2 border-l border-border pl-2" role="group" aria-label={t('nearby.or')}>
              {PRESET_CITIES.map((city) => {
                const active = !gpsActive && selectedCity.name === city.name
                return (
                  <button
                    key={city.name}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setUseGps(false)
                      setSelectedCity(city)
                    }}
                    className={chip(active)}
                  >
                    {city.name}
                  </button>
                )
              })}
            </div>
          </div>

          <div role="search" className="min-w-0 lg:ml-auto lg:w-80">
            <SearchInput
              value={searchFilter}
              onChange={setSearchFilter}
              placeholder={t('nearby.filterPlaceholder')}
              ariaLabel={t('nearby.filterPlaceholder')}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <p className="text-sm font-semibold" aria-live="polite">
            {loading ? t('common.loading') : error ? null : t('nearby.found', { count: offers.length, radius })}
          </p>
          <Button size="sm" onClick={() => setView('map')} className="h-9 gap-1.5 lg:hidden">
            <MapIcon className="size-4" aria-hidden="true" />
            {t('nearby.viewMap')}
          </Button>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-muted-foreground sm:inline">{t('nearby.radius')}</span>
            <div className="flex overflow-hidden rounded-md border border-border bg-card" role="group" aria-label={t('nearby.radius')}>
              {RADIUS_OPTIONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={radius === r}
                  onClick={() => setRadius(r)}
                  className={cn(
                    'h-9 cursor-pointer border-l border-border px-3 text-sm font-semibold whitespace-nowrap transition-colors first:border-l-0',
                    radius === r ? 'bg-primary-soft text-primary' : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {r} km
                </button>
              ))}
            </div>
          </div>
        </div>

        {useGps && (permission === 'denied' || permission === 'unavailable') && (
          <p role="alert" className="rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {t(`nearby.${permission}`)}
          </p>
        )}
      </section>

      {loading ? (
        <OfferListSkeleton />
      ) : error ? (
        <ErrorState onRetry={() => setNonce((n) => n + 1)} />
      ) : offers.length === 0 ? (
        <EmptyState title={t('nearby.noNearby')} hint={t('nearby.emptyHint')} />
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,27rem)_minmax(0,1fr)]">
          <div ref={listRef} className={cn('min-w-0 space-y-7', view === 'map' && 'hidden lg:block')}>
            {groups.map(({ range, offers: list }) => (
              <section key={range?.from ?? 'area'} className="space-y-3">
                <h2 className="flex items-baseline justify-between gap-3 font-display text-lg font-bold tracking-tight">
                  {groupTitle(range)}
                  <span className="text-sm font-medium text-muted-foreground">{list.length}</span>
                </h2>
                <ul className="space-y-3">
                  {list.map((offer) => (
                    <li key={offer.id} data-offer={offer.id}>
                      <NearbyOfferRow
                        offer={offer}
                        selected={selectedId === offer.id}
                        onHover={setHoveredId}
                        onShowOnMap={hasConfirmedBranch(offer) ? () => select(offer.id) : undefined}
                      />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            <p className="text-xs text-pretty text-muted-foreground">
              {t('nearby.approxNote')} {t('nearby.permissionHint')}
            </p>
          </div>

          <div
            ref={mapRef}
            className={cn(
              'relative isolate h-[calc(100dvh-9.5rem)] min-h-96 scroll-mt-20 overflow-hidden rounded-xl border border-border shadow-card lg:sticky lg:top-24 lg:block lg:h-[calc(100dvh-7.5rem)]',
              view === 'list' && 'hidden'
            )}
          >
            <OfferMap
              offers={offers}
              userLocation={activeLocation}
              radiusKm={radius}
              className="h-full w-full"
              selectedOfferId={selectedId}
              focusOfferId={pick?.fromList ? selectedId : null}
              hoveredOfferId={hoveredId}
              onSelect={selectFromMap}
            />
            <Button size="sm" onClick={() => setView('list')} className="absolute top-3 left-3 z-[1000] h-9 gap-1.5 shadow-elevated lg:hidden">
              <List className="size-4" aria-hidden="true" />
              {t('nearby.viewList')}
            </Button>
            {pick && selected ? (
              <div className="absolute inset-x-3 bottom-7 z-[1000] rounded-xl border border-border bg-card shadow-elevated sm:right-auto sm:w-96">
                <div className="flex items-center gap-1 border-b border-border py-1 pr-1 pl-3">
                  <p className="min-w-0 flex-1 truncate text-sm font-semibold text-muted-foreground">
                    {[
                      pick.ids.length > 1 && t('nearby.position', { index: pick.index + 1, total: pick.ids.length }),
                      selected.bank && (getBankInfo(selected.bank)?.name ?? selected.bank),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  {pick.ids.length > 1 ? (
                    <>
                      <Button variant="ghost" size="icon" aria-label={t('nearby.previous')} onClick={() => step(-1)}>
                        <ChevronLeft className="size-5" aria-hidden="true" />
                      </Button>
                      <Button variant="ghost" size="icon" aria-label={t('nearby.next')} onClick={() => step(1)}>
                        <ChevronRight className="size-5" aria-hidden="true" />
                      </Button>
                    </>
                  ) : null}
                  <Button variant="ghost" size="icon" aria-label={t('nearby.closeCard')} onClick={() => setPick(null)}>
                    <X className="size-5" aria-hidden="true" />
                  </Button>
                </div>
                <Link href={`/offers/${selected.id}`} className="group flex gap-3 p-3">
                  <OfferImage
                    key={selected.id}
                    imageUrl={selected.image_url}
                    alt=""
                    name={getMerchantName(selected)}
                    className="aspect-square w-20 shrink-0 rounded-lg border border-border"
                  />
                  <div className="min-w-0">
                    <p className="line-clamp-1 font-display font-bold group-hover:text-primary">{getMerchantName(selected)}</p>
                    <DiscountLabel offer={selected} className="text-base" />
                    <p className="line-clamp-2 text-sm text-muted-foreground">{getDisplayTitle(selected)}</p>
                  </div>
                </Link>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  )
}

function NearbyOfferRow({
  offer,
  selected,
  onHover,
  onShowOnMap,
}: {
  offer: Offer
  selected: boolean
  onHover: (id: string | null) => void
  onShowOnMap?: () => void
}) {
  const { t, lang } = useI18n()
  const merchant = getMerchantName(offer)
  const branch = offer.matched_branch_name || offer.geo_locations?.[0]?.name
  const address =
    offer.matched_branch_address || offer.geo_locations?.[0]?.address || offer.merchant_location
  const areaOnly = getAreaOnlyLabel(offer)
  // A distance to a town centre is not a distance to a branch.
  const hasDistance = offer.distance_km != null && hasConfirmedBranch(offer)
  const place = areaOnly
    ? `${t('location.areaOnly', { area: areaOnly })} · ${t('nearby.notOnMap')}`
    : [branch !== merchant && branch, address && cleanLocationText(address)].filter(Boolean).join(' · ')
  const title = getDisplayTitle(offer)

  return (
    <article
      data-selected={selected ? 'true' : undefined}
      onMouseEnter={() => onHover(offer.id)}
      onMouseLeave={() => onHover(null)}
      className={cn(
        'relative flex gap-3.5 rounded-xl border bg-card p-3 shadow-card transition-[border-color,box-shadow] duration-200 hover:shadow-elevated',
        selected ? 'border-primary ring-1 ring-primary' : 'border-border hover:border-primary/40'
      )}
    >
      <OfferImage
        imageUrl={offer.image_url}
        alt={`${merchant} promotion`}
        name={merchant}
        className="aspect-square w-24 shrink-0 self-start rounded-lg border border-border"
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <h3 className="line-clamp-2 min-w-0 font-display leading-snug font-bold">
            <Link href={`/offers/${offer.id}`} className="after:absolute after:inset-0 after:rounded-xl">
              {merchant}
            </Link>
          </h3>
          {hasDistance && <span className="shrink-0 text-sm font-bold">{formatDistance(offer.distance_km as number)}</span>}
        </div>
        <DiscountLabel offer={offer} className="text-base" />
        {title !== merchant && <p className="line-clamp-1 text-sm text-muted-foreground">{title}</p>}
        {place && (
          <p className="mt-1 flex items-start gap-1 text-[13px] leading-5 text-muted-foreground">
            <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <span className="line-clamp-2 min-w-0 break-words">{place}</span>
          </p>
        )}
        <div className="mt-auto flex items-end justify-between gap-3 pt-2 text-[13px] leading-5 text-muted-foreground">
          <p className="min-w-0">
            {[
              offer.bank && (getBankInfo(offer.bank)?.name ?? offer.bank),
              offer.valid_to && `${t('offer.validUntil')} ${formatDate(offer.valid_to, lang)}`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
          {onShowOnMap && (
            <button
              type="button"
              onClick={onShowOnMap}
              aria-pressed={selected}
              className="relative z-10 shrink-0 cursor-pointer font-semibold text-primary underline-offset-4 hover:underline"
            >
              {t('nearby.showOnMap')}
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
