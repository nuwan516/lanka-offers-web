'use client'

import Link from 'next/link'
import { Globe, Heart, MapPin } from 'lucide-react'

import { BankBadge } from '@/components/shared/bank-badge'
import { DiscountLabel } from '@/components/shared/discount-badge'
import { useI18n } from '@/i18n'
import { useSavedOffers } from '@/hooks/use-saved-offers'
import {
  daysLeft,
  decodeHtmlEntities,
  formatDate,
  formatDistance,
  getAreaOnlyLabel,
  getConciseLocationLabel,
  hasConfirmedBranch,
  getMerchantName,
  isExpired,
} from '@/lib/offers'
import { cn } from '@/lib/utils'
import type { Offer } from '@/types'
import { OfferImage } from './offer-image'

interface OfferCardProps {
  offer: Offer
  className?: string
}

export function OfferCard({ offer, className }: OfferCardProps) {
  const { t, lang } = useI18n()
  const { isSaved, toggleSave } = useSavedOffers()
  const saved = isSaved(offer.id)
  const merchant = getMerchantName(offer)
  const expired = isExpired(offer.valid_to)
  const remaining = daysLeft(offer.valid_to)
  const locationLabel = getConciseLocationLabel(offer)
  const areaOnly = getAreaOnlyLabel(offer)
  // A distance to a town centre is not a distance to a branch.
  const hasDistance =
    offer.distance_km !== undefined && offer.distance_km !== null && hasConfirmedBranch(offer)

  const place = offer.location_scope === 'ONLINE'
    ? { text: t('location.onlineShort'), online: true }
    : offer.location_scope === 'NATIONWIDE'
      ? { text: t('location.nationwideShort'), online: false }
      : areaOnly
        ? { text: t('location.areaOnly', { area: areaOnly }), online: false }
        : locationLabel
          ? { text: locationLabel.text, online: locationLabel.isOnline }
          : null

  const validity = expired
    ? t('offer.expired')
    : remaining === 0
      ? t('offer.lastDay')
      : offer.valid_to
        ? `${t('offer.validUntil')} ${formatDate(offer.valid_to, lang)}`
        : null

  return (
    <article
      className={cn(
        'group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-card transition-[transform,box-shadow,border-color]',
        'hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-md focus-within:border-primary/40',
        expired && 'opacity-70',
        className
      )}
    >
      <div className="relative">
        <OfferImage
          imageUrl={offer.image_url}
          alt={`${merchant} promotion`}
          className="rounded-none rounded-t-2xl"
        />
        <div className="absolute top-2 right-2 z-10">
          <DiscountLabel offer={offer} />
        </div>
        {offer.category && (
          <span className="absolute bottom-3 left-3 z-10 max-w-[70%] truncate rounded-full bg-card/95 px-2.5 py-1 text-[11px] font-medium text-foreground shadow-sm backdrop-blur-sm">
            {offer.category}
          </span>
        )}
        <button
          type="button"
          onClick={() => toggleSave(offer.id)}
          aria-pressed={saved}
          aria-label={saved ? t('offer.remove') : t('offer.save')}
          className="absolute top-2.5 left-2.5 z-10 inline-flex size-9 items-center justify-center rounded-full bg-card/90 text-muted-foreground shadow-sm backdrop-blur-sm transition-colors hover:bg-card hover:text-primary"
        >
          <Heart className={cn('size-4', saved && 'fill-current text-primary')} />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        {offer.bank ? <BankBadge bankName={offer.bank} /> : null}

        <div className="min-w-0 space-y-1">
          <h3 className="truncate text-base font-semibold text-foreground">
            <Link
              href={`/offers/${offer.id}`}
              className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
            >
              {merchant}
            </Link>
          </h3>
          <p className="line-clamp-2 min-h-10 text-sm leading-5 text-muted-foreground">
            {decodeHtmlEntities(offer.title)}
          </p>
        </div>

        <div className="mt-auto space-y-2 border-t border-border/70 pt-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            {hasDistance ? (
              <span className="inline-flex items-center gap-1 font-medium text-foreground">
                <MapPin className="size-3.5 text-primary" aria-hidden="true" />
                {formatDistance(offer.distance_km as number)}
              </span>
            ) : locationLabel ? (
              <span className="inline-flex min-w-0 items-center gap-1">
                {locationLabel.isOnline ? (
                  <Globe className="size-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                )}
                <span className="truncate">{locationLabel.text}</span>
              </span>
            ) : null}
            {offer.card_type && <span>{offer.card_type}</span>}
          </div>
          {validity && (
            <p
              className={cn(
                'text-xs text-muted-foreground',
                expired && 'font-medium text-destructive',
                !expired && remaining !== null && remaining <= 7 && 'font-medium text-warning'
              )}
            >
              {validity}
            </p>
          )}
        </div>
      </div>
    </article>
  )
}
