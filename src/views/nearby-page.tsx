'use client'

import { ChevronLeft, ChevronRight, Crosshair, List, Map as MapIcon, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { OfferListSkeleton } from '@/components/shared/skeletons'
import { ErrorState } from '@/components/shared/error-state'
import { EmptyState } from '@/components/shared/empty-state'
import { DiscountLabel } from '@/components/shared/discount-badge'
import { SearchInput } from '@/components/shared/search-input'
import { PageHeader } from '@/components/shared/page-header'
import { PlaceHeading } from '@/components/shared/place-picker'
import { NearbyOfferRow, OfferImage } from '@/features/offers'
import { useI18n } from '@/i18n'
import { getBankInfo } from '@/lib/banks'
import { groupByDistance, matchesNearby, sortNearest } from '@/lib/distance-groups'
import { merchantGroup } from '@/lib/merchant-groups'
import { PLACES } from '@/lib/places'
import { usePlace } from '@/hooks/use-place'
import { fetchNearbyOffers } from '@/services/api/offers'
import { getCardPreferences } from '@/services/storage'
import { getDisplayTitle, getMerchantName, hasConfirmedBranch } from '@/lib/offers'
import { cn } from '@/lib/utils'
import type { Offer } from '@/types'

const OfferMap = dynamic(() => import('@/components/shared/offer-map').then((m) => m.OfferMap), {
  ssr: false,
})

const RADIUS_OPTIONS = [5, 10, 25, 50]
const DEFAULT_RADIUS = 25
const ALL = 'all'

interface Filters {
  radius: number
  bank: string
  /** A merchantGroup key. */
  group: string
  search: string
}

/** Filters live in the address, so Back, refresh and shared links keep them. */
function readFilters(): Filters {
  const q = new URLSearchParams(window.location.search)
  const radius = Number(q.get('radius'))
  return {
    radius: RADIUS_OPTIONS.includes(radius) ? radius : DEFAULT_RADIUS,
    bank: q.get('bank') ?? '',
    group: q.get('for') ?? '',
    search: q.get('q') ?? '',
  }
}

function writeUrl(path: string, f: Filters) {
  const q = new URLSearchParams()
  if (f.radius !== DEFAULT_RADIUS) q.set('radius', String(f.radius))
  if (f.bank) q.set('bank', f.bank)
  if (f.group) q.set('for', f.group)
  if (f.search) q.set('q', f.search)
  window.history.replaceState(null, '', q.size ? `${path}?${q}` : path)
}

/** How many offers each key has, most first. */
function countBy(offers: Offer[], key: (o: Offer) => string | undefined): Array<[string, number]> {
  const counts = new Map<string, number>()
  for (const o of offers) {
    const k = key(o)
    if (k) counts.set(k, (counts.get(k) ?? 0) + 1)
  }
  return [...counts].sort((a, b) => b[1] - a[1])
}

export function NearbyPage() {
  const { t, lang } = useI18n()
  const pathname = usePathname() || '/nearby'
  const { ready, city, lat, lng, requesting, problem, choosePlace, locateDevice } = usePlace(pathname.split('/')[2])

  // Null until the address has been read, which only the browser can do.
  const [filters, setFilters] = useState<Filters | null>(null)
  const { radius, bank, group, search } = filters ?? { radius: DEFAULT_RADIUS, bank: '', group: '', search: '' }
  const [myBank, setMyBank] = useState('')
  const [view, setView] = useState<'list' | 'map'>('list')
  // The offers at the pressed pin, and which of them is shown.
  const [pick, setPick] = useState<{ ids: string[]; index: number; fromList?: boolean } | null>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<HTMLDivElement>(null)
  const [nonce, setNonce] = useState(0)

  const [loaded, setLoaded] = useState<Offer[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const offers = useMemo(
    () => loaded.filter((o) => matchesNearby(o, { bank, group, search })),
    [loaded, bank, group, search]
  )
  const groups = useMemo(() => groupByDistance(offers), [offers])
  // Each list counts what choosing it would show, so it ignores its own filter only.
  const kinds = useMemo(() => {
    const list = countBy(loaded.filter((o) => matchesNearby(o, { bank, search })), (o) => merchantGroup(o.category))
    if (group && !list.some(([k]) => k === group)) list.push([group, 0])
    return list.sort((a, b) => Number(a[0] === 'other') - Number(b[0] === 'other'))
  }, [loaded, bank, search, group])
  const banks = useMemo(() => {
    const list = countBy(loaded.filter((o) => matchesNearby(o, { group, search })), (o) => o.bank?.toLowerCase())
    for (const code of [bank, myBank]) if (code && !list.some(([k]) => k === code)) list.push([code, 0])
    return list.sort((a, b) => Number(b[0] === myBank) - Number(a[0] === myBank))
  }, [loaded, group, search, bank, myBank])
  const from = useMemo(() => ({ lat, lng }), [lat, lng])
  const selectedId = pick ? pick.ids[pick.index] : null
  const selected = offers.find((o) => o.id === selectedId)

  useEffect(() => {
    setFilters(readFilters())
    setMyBank(getCardPreferences().bank?.toLowerCase() ?? '')
  }, [])

  const update = (patch: Partial<Filters>) => {
    const next = { radius, bank, group, search, ...patch }
    setFilters(next)
    setPick(null)
    writeUrl(pathname, next)
  }

  const canLoad = ready && filters !== null
  useEffect(() => {
    if (!canLoad) return
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    setPick(null)

    // Coordinates are sent to the API only to compute distances.
    fetchNearbyOffers({ lat, lng, radius, limit: 500 }, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return
        setLoaded(sortNearest(data))
        setLoading(false)
      })
      .catch((err: Error) => {
        if (controller.signal.aborted) return
        setError(err)
        setLoading(false)
      })

    return () => controller.abort()
  }, [canLoad, lat, lng, radius, nonce])

  // Phones show either the list or the map; opening the map brings all of it on screen.
  const shownView = useRef(view)
  useEffect(() => {
    if (shownView.current === view) return
    shownView.current = view
    if (window.matchMedia('(min-width: 64rem)').matches) return
    if (view === 'map') mapRef.current?.scrollIntoView()
    else window.scrollTo({ top: 0 })
  }, [view])

  const choose = (slug: string) => {
    choosePlace(slug)
    writeUrl(`/nearby/${slug}`, { radius, bank, group, search })
  }
  const locate = async () => {
    if (await locateDevice()) writeUrl('/nearby', { radius, bank, group, search })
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

  const wider = RADIUS_OPTIONS.find((r) => r > radius)

  const chip = (active: boolean) =>
    cn(
      'h-9 shrink-0 cursor-pointer rounded-md border px-3 text-sm font-semibold whitespace-nowrap transition-colors',
      active
        ? 'border-primary-fill bg-primary-fill text-primary-fill-foreground'
        : 'border-border bg-card text-foreground/80 hover:border-primary/40 hover:text-foreground'
    )

  return (
    <div className="container-page space-y-5 py-6 lg:py-8">
      <PageHeader
        title={<PlaceHeading city={city} ready={ready} onChoose={choose} onLocate={locate} />}
        subtitle={
          <span aria-live="polite">
            {loading ? t('common.loading') : error ? null : t('nearby.nearest', { count: offers.length, radius })}
          </span>
        }
        actions={
          city ? (
            <Button variant="outline" onClick={locate} disabled={requesting} className="gap-2">
              <Crosshair className="size-4" aria-hidden="true" />
              {requesting ? t('nearby.requesting') : t('nearby.gps')}
            </Button>
          ) : null
        }
      />

      <section aria-label={t('filters.title')} className="space-y-3">
        {problem && (
          <p role="alert" className="rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {t(`nearby.${problem}`)}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <div role="search" className="flex w-full min-w-0 lg:w-auto lg:flex-1">
            <SearchInput
              value={search}
              onChange={(value) => update({ search: value })}
              placeholder={t('nearby.filterPlaceholder')}
              ariaLabel={t('nearby.filterPlaceholder')}
            />
          </div>
          <Select value={bank || ALL} onValueChange={(v) => update({ bank: v === ALL ? '' : v })}>
            <SelectTrigger className="min-w-0 flex-1 bg-card lg:w-60 lg:flex-none" aria-label={t('filters.bank')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t('filters.allBanks')}</SelectItem>
              {banks.map(([code, count]) => {
                const name = getBankInfo(code)?.name ?? code
                return (
                  <SelectItem key={code} value={code}>
                    {code === myBank ? t('nearby.myBank', { bank: name }) : name} ({count})
                  </SelectItem>
                )
              })}
            </SelectContent>
          </Select>
          <div className="flex shrink-0 overflow-hidden rounded-md border border-border bg-card" role="group" aria-label={t('nearby.radius')}>
            {RADIUS_OPTIONS.map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={radius === r}
                aria-label={`${r} km`}
                onClick={() => update({ radius: r })}
                className={cn(
                  'h-10 cursor-pointer border-l border-border px-2.5 text-sm font-semibold whitespace-nowrap transition-colors first:border-l-0 sm:px-3',
                  radius === r ? 'bg-primary-soft text-primary' : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {r}
                <span className={cn(radius !== r && 'hidden sm:inline')}> km</span>
              </button>
            ))}
          </div>
        </div>

        {kinds.length > 1 || group ? (
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label={t('filters.category')}>
            <button type="button" aria-pressed={!group} onClick={() => update({ group: '' })} className={chip(!group)}>
              {t('common.all')}
            </button>
            {kinds.map(([key, count]) => (
              <button key={key} type="button" aria-pressed={group === key} onClick={() => update({ group: group === key ? '' : key })} className={chip(group === key)}>
                {t(`merchants.group.${key}`)} <span className="font-normal opacity-75">{count}</span>
              </button>
            ))}
          </div>
        ) : null}
      </section>

      {loading && loaded.length === 0 ? (
        <OfferListSkeleton />
      ) : error ? (
        <ErrorState onRetry={() => setNonce((n) => n + 1)} />
      ) : offers.length === 0 ? (
        loaded.length > 0 ? (
          <EmptyState title={t('nearby.noMatch')} actionLabel={t('filters.clear')} onAction={() => update({ bank: '', group: '', search: '' })} />
        ) : (
          <EmptyState
            title={t('nearby.noNearby')}
            hint={t('nearby.emptyHint')}
            actionLabel={wider ? t('nearby.widen', { km: wider }) : undefined}
            onAction={wider ? () => update({ radius: wider }) : undefined}
          />
        )
      ) : (
        <div aria-busy={loading} className={cn('grid items-start gap-6 transition-opacity lg:grid-cols-[minmax(0,27rem)_minmax(0,1fr)]', loading && 'opacity-60')}>
          <div ref={listRef} className={cn('min-w-0 space-y-7', view === 'map' && 'hidden lg:block')}>
            {groups.map(({ range, offers: list }) => (
              <section key={range?.from ?? 'area'} className="space-y-3">
                <h2 className="flex items-baseline justify-between gap-3 font-display text-lg font-bold tracking-tight">
                  {groupTitle(range)}
                  <span className="text-sm font-medium text-muted-foreground">{list.length}</span>
                </h2>
                <ul className="space-y-3">
                  {list.map((offer) => (
                    // Rows far down a long list are not drawn until they come near the screen.
                    <li key={offer.id} data-offer={offer.id} className="[contain-intrinsic-size:auto_10rem] [content-visibility:auto]">
                      <NearbyOfferRow
                        offer={offer}
                        from={from}
                        selected={selectedId === offer.id}
                        onHover={setHoveredId}
                        onShowOnMap={hasConfirmedBranch(offer) ? () => select(offer.id) : undefined}
                      />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            {wider ? (
              <Button variant="outline" className="w-full" onClick={() => update({ radius: wider })}>
                {t('nearby.widen', { km: wider })}
              </Button>
            ) : null}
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
              userLocation={from}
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

      {view === 'list' && offers.length > 0 ? (
        <Button
          onClick={() => setView('map')}
          className="fixed bottom-[calc(env(safe-area-inset-bottom)+4.25rem)] left-1/2 z-30 -translate-x-1/2 gap-2 shadow-elevated md:bottom-6 lg:hidden"
        >
          <MapIcon className="size-4" aria-hidden="true" />
          {t('nearby.viewMap')}
        </Button>
      ) : null}

      <nav aria-labelledby="towns-heading" className={cn('border-t border-border pt-6', view === 'map' && 'hidden lg:block')}>
        <h2 id="towns-heading" className="font-display text-lg font-bold tracking-tight">{t('nearby.otherTowns')}</h2>
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2.5 text-sm">
          {PLACES.filter((p) => p !== city).map((p) => (
            <li key={p.slug}>
              <Link href={`/nearby/${p.slug}`} onClick={() => choosePlace(p.slug)} className="text-muted-foreground underline-offset-4 hover:text-primary hover:underline">
                {p[lang]}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
