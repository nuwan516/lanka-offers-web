'use client'

import Link from 'next/link'
import { MapPin, Navigation } from 'lucide-react'

import { DiscountLabel } from '@/components/shared/discount-badge'
import { useI18n } from '@/i18n'
import { getBankInfo } from '@/lib/banks'
import { nearestBranch } from '@/lib/distance-groups'
import {
  cleanLocationText,
  daysLeft,
  formatDate,
  formatDistance,
  getAreaOnlyLabel,
  getDisplayTitle,
  getMerchantName,
  hasConfirmedBranch,
} from '@/lib/offers'
import { cn } from '@/lib/utils'
import type { Offer } from '@/types'
import { OfferImage } from './offer-image'

const actionClass =
  'relative z-10 inline-flex cursor-pointer items-center gap-1 py-0.5 font-semibold text-primary underline-offset-4 hover:underline'

/** One offer in a nearest-first list: who, how far, how much, where, and how to get there. */
export function NearbyOfferRow({
  offer,
  from,
  selected = false,
  onHover,
  onShowOnMap,
}: {
  offer: Offer
  /** The point distances are measured from. */
  from: { lat: number; lng: number }
  selected?: boolean
  onHover?: (id: string | null) => void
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
  const target = nearestBranch(offer, from)
  const remaining = daysLeft(offer.valid_to)

  return (
    <article
      data-selected={selected ? 'true' : undefined}
      onMouseEnter={() => onHover?.(offer.id)}
      onMouseLeave={() => onHover?.(null)}
      className={cn(
        'relative flex h-full gap-3 rounded-xl sm:gap-3.5 border bg-card p-3 shadow-card transition-[border-color,box-shadow] duration-200 hover:shadow-elevated',
        selected ? 'border-primary ring-1 ring-primary' : 'border-border hover:border-primary/40'
      )}
    >
      <OfferImage
        imageUrl={offer.image_url}
        alt={`${merchant} promotion`}
        name={merchant}
        className="aspect-square w-20 shrink-0 self-start sm:w-24 rounded-lg border border-border"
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
        <p className="mt-1 text-[13px] leading-5 text-muted-foreground">
          {offer.bank ? <span className="font-semibold text-foreground">{getBankInfo(offer.bank)?.name ?? offer.bank}</span> : null}
          {offer.bank && offer.valid_to ? ' · ' : null}
          {offer.valid_to ? (
            <span className={cn(remaining !== null && remaining <= 7 && 'font-semibold text-warning')}>
              {remaining === 0 ? t('offer.lastDay') : `${t('offer.validUntil')} ${formatDate(offer.valid_to, lang)}`}
            </span>
          ) : null}
        </p>
        {target ? (
          <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-2 text-[13px] leading-5">
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${target.lat},${target.lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className={actionClass}
            >
              <Navigation className="size-3.5" aria-hidden="true" />
              {t('nearby.getDirections')}
            </a>
            {onShowOnMap ? (
              <button type="button" onClick={onShowOnMap} aria-pressed={selected} className={actionClass}>
                <MapPin className="size-3.5" aria-hidden="true" />
                {t('nearby.showOnMap')}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </article>
  )
}
