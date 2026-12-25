'use client'

import { ArrowRight, Calendar, Globe, MapPin } from 'lucide-react'

import { DiscoveryCard } from '@/components/discovery/discovery-card'
import { OfferEntityBadge } from '@/components/shared/offer-entity-badge'
import { CategoryPillBadge } from '@/components/shared/category-badge'
import { DiscountLabel } from '@/components/shared/discount-badge'
import { useI18n } from '@/i18n'
import { useSavedOffers } from '@/hooks/use-saved-offers'
import {
  daysLeft,
  getAreaOnlyLabel,
  getConciseLocationLabel,
  getDisplayTitle,
  getMerchantName,
  hasConfirmedBranch,
  isExpired,
  formatDate,
  formatDistance,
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
  const displayTitle = getDisplayTitle(offer)
  const onToggleSave = () =>
    toggleSave(offer.id, { title: displayTitle, merchantName: merchant })
  const expired = isExpired(offer.valid_to)
  const remaining = daysLeft(offer.valid_to)
  const locationLabel = getConciseLocationLabel(offer)
  const areaOnly = getAreaOnlyLabel(offer)
  const hasDistance =
    offer.distance_km !== undefined && offer.distance_km !== null && hasConfirmedBranch(offer)

  const validity = expired
    ? t('offer.expired')
    : remaining === 0
      ? t('offer.lastDay')
      : offer.valid_from && offer.valid_to
        ? `${formatDate(offer.valid_from, lang)} – ${formatDate(offer.valid_to, lang)}`
        : offer.valid_to
          ? `${t('offer.validUntil')} ${formatDate(offer.valid_to, lang)}`
          : offer.valid_from
            ? `${t('offer.validFrom')} ${formatDate(offer.valid_from, lang)}`
            : null

  return (
    <DiscoveryCard
      href={`/offers/${offer.id}`}
      title={merchant}
      subtitle={displayTitle}
      className={className}
      expired={expired}
      saved={saved}
      onToggleSave={onToggleSave}
      saveLabel={t('offer.save')}
      unsaveLabel={t('offer.remove')}
      media={
        <OfferImage
          imageUrl={offer.image_url}
          alt={`${merchant} promotion`}
          label={merchant}
          className="rounded-none"
        />
      }
      badge={<DiscountLabel offer={offer} variant="ribbon" />}
      mediaFooter={
        offer.category ? (
          <CategoryPillBadge
            category={offer.category}
            className="absolute bottom-3 left-3 z-10 max-w-[75%]"
          />
        ) : null
      }
      eyebrow={<OfferEntityBadge offer={offer} />}
      meta={
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs text-muted-foreground">
          {offer.card_type ? (
            <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground">
              {offer.card_type}
            </span>
          ) : null}
          {hasDistance ? (
            <span className="inline-flex items-center gap-1 font-semibold text-primary">
              <MapPin className="size-3.5" aria-hidden="true" />
              {formatDistance(offer.distance_km as number)}
            </span>
          ) : locationLabel ? (
            <span className="inline-flex min-w-0 items-center gap-1">
              {locationLabel.isOnline ? (
                <Globe className="size-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
              )}
              <span className="truncate">
                {areaOnly ? t('location.areaOnly', { area: areaOnly }) : locationLabel.text}
              </span>
            </span>
          ) : null}
        </div>
      }
      footer={
        validity ? (
          <p
            className={cn(
              'inline-flex items-center gap-1.5 text-xs text-muted-foreground',
              expired && 'font-semibold text-destructive',
              !expired && remaining !== null && remaining <= 7 && 'font-semibold text-warning'
            )}
          >
            <Calendar className="size-3.5 shrink-0" aria-hidden="true" />
            {validity}
          </p>
        ) : null
      }
      action={
        // Visual affordance only: the heading link already stretches over the card,
        // so there is a single tab stop and one accessible name per card.
        <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary transition-all duration-200 group-hover:gap-1.5">
          {t('offer.viewOffer')}
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </span>
      }
    />
  )
}
