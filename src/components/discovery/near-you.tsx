'use client'

import Link from 'next/link'
import { Crosshair } from 'lucide-react'
import { useEffect, useState } from 'react'

import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/shared/error-state'
import { PlaceHeading } from '@/components/shared/place-picker'
import { Skeleton } from '@/components/ui/skeleton'
import { NearbyOfferRow } from '@/features/offers'
import { usePlace } from '@/hooks/use-place'
import { useI18n } from '@/i18n'
import { nearestPlaces } from '@/lib/distance-groups'
import type { MerchantGroup } from '@/lib/merchant-groups'
import { fetchNearbyOffers } from '@/services/api/offers'
import type { Offer } from '@/types'

const COUNT = 6
const NEEDS: MerchantGroup[] = ['food', 'stay', 'fashion', 'health', 'home', 'travel']

/** Home: the closest confirmed branches with an offer, and short ways into the full Nearby page. */
export function NearYou() {
  const { t } = useI18n()
  const { ready, city, lat, lng, requesting, problem, choosePlace, locateDevice } = usePlace()
  const [offers, setOffers] = useState<Offer[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [nonce, setNonce] = useState(0)

  useEffect(() => {
    if (!ready) return
    const controller = new AbortController()
    setOffers(null)
    setFailed(false)
    // The API sorts by distance, so one small page at the widest radius holds the nearest ones.
    fetchNearbyOffers({ lat, lng, radius: 50, limit: 30 }, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setOffers(nearestPlaces(data, { lat, lng }, COUNT))
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true)
      })
    return () => controller.abort()
  }, [ready, lat, lng, nonce])

  const href = city ? `/nearby/${city.slug}` : '/nearby'

  return (
    <section aria-labelledby="near-heading" className="container-page mt-10 space-y-4 sm:mt-14 sm:space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h2 id="near-heading" className="min-w-0 font-display text-xl font-bold tracking-tight sm:text-2xl">
          <PlaceHeading city={city} ready={ready} onChoose={choosePlace} onLocate={locateDevice} />
        </h2>
        {city ? (
          <Button variant="outline" size="sm" onClick={locateDevice} disabled={requesting} className="h-9 gap-1.5">
            <Crosshair className="size-4" aria-hidden="true" />
            {requesting ? t('nearby.requesting') : t('nearby.gps')}
          </Button>
        ) : null}
      </div>
      {problem ? (
        <p role="alert" className="rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {t(`nearby.${problem}`)}
        </p>
      ) : null}

      {failed ? (
        <ErrorState onRetry={() => setNonce((n) => n + 1)} />
      ) : offers?.length === 0 ? (
        <p className="surface-panel px-5 py-8 text-center text-sm text-muted-foreground">{t('nearby.homeEmpty')}</p>
      ) : (
        <ul aria-busy={!offers} className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {offers
            ? offers.map((o) => (
                <li key={o.id} className="max-md:nth-[n+5]:hidden">
                  <NearbyOfferRow offer={o} from={{ lat, lng }} />
                </li>
              ))
            : Array.from({ length: COUNT }, (_, i) => (
                <li key={i} aria-hidden="true" className="max-md:nth-[n+5]:hidden">
                  <Skeleton className="h-40 rounded-xl" />
                </li>
              ))}
        </ul>
      )}

      <div className="flex flex-col gap-3 border-t border-border pt-4 lg:flex-row lg:items-center">
        <p className="shrink-0 text-sm font-semibold">{t('nearby.need')}</p>
        <div className="no-scrollbar -mx-4 flex min-w-0 flex-1 gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          {NEEDS.map((key) => (
            <Link
              key={key}
              href={`${href}?for=${key}`}
              className="shrink-0 rounded-md border border-border bg-card px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors hover:border-primary/40 hover:text-primary"
            >
              {t(`merchants.group.${key}`)}
            </Link>
          ))}
        </div>
        <Button asChild className="shrink-0">
          <Link href={href}>{t('nearby.seeAll')}</Link>
        </Button>
      </div>
    </section>
  )
}
