'use client'

import { DiscoveryCard } from '@/components/discovery/discovery-card'
import { BankBadge } from '@/components/shared/bank-badge'
import { DiscountLabel } from '@/components/shared/discount-badge'
import { useI18n } from '@/i18n'
import { useSavedOffers } from '@/hooks/use-saved-offers'
import {
  daysLeft,
  formatLkr,
  getAreaOnlyLabel,
  getCardLabels,
  getConciseLocationLabel,
  getDiscountPresentation,
  getDisplayTitle,
  getMerchantName,
  getZeroInterestMonths,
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

  const startsLater = (daysLeft(offer.valid_from) ?? 0) > 0
  const validUntil = offer.valid_to ? `${t('offer.validUntil')} ${formatDate(offer.valid_to, lang)}` : null
  const validity = expired
    ? t('offer.expired')
    : remaining === 0
      ? t('offer.lastDay')
      : offer.valid_from && (startsLater || !offer.valid_to)
        ? [`${t('offer.validFrom')} ${formatDate(offer.valid_from, lang)}`, formatDate(offer.valid_to, lang)]
            .filter(Boolean)
            .join(' – ')
        : remaining !== null && remaining <= 14
          ? `${validUntil} · ${t('offer.daysLeft', { count: remaining })}`
          : validUntil

  const cards = getCardLabels(offer)
  const minSpend = formatLkr(offer.min_spend)
  // Without a discount the instalment plan is already the headline.
  const instalmentMonths = getDiscountPresentation(offer) ? getZeroInterestMonths(offer) : []
  const facts = [
    offer.category,
    cards.join(', '),
    minSpend && `${t('offer.minSpend')} ${minSpend.replace(' ', '\u00a0')}`,
    instalmentMonths.length > 0 && t('offer.zeroMonths', { months: instalmentMonths.join(', ') }),
  ].filter(Boolean)
  const place = hasDistance
    ? formatDistance(offer.distance_km as number)
    : areaOnly
      ? t('location.areaOnly', { area: areaOnly })
      : locationLabel?.text

  return (
    <DiscoveryCard
      href={`/offers/${offer.id}`}
      title={merchant}
      subtitle={displayTitle === merchant ? null : displayTitle}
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
          name={merchant}
          className="aspect-auto h-full sm:aspect-[16/10] sm:h-auto"
        />
      }
      headline={<DiscountLabel offer={offer} />}
      eyebrow={offer.bank ? <BankBadge bankName={offer.bank} logoUrl={offer.bank_logo_url} /> : null}
      meta={
        <div className="mt-auto pt-2.5 text-[13px] leading-5 text-muted-foreground">
          {facts.length > 0 ? <p>{facts.join(' · ')}</p> : null}
          <div className="mt-2.5 flex flex-wrap justify-between gap-x-4 gap-y-0.5 border-t border-border pt-2.5">
            {place ? <p className={cn('line-clamp-2 min-w-0', hasDistance && 'font-semibold text-foreground')}>{place}</p> : null}
            {validity ? (
              <p
                className={cn(
                  expired && 'font-semibold text-destructive',
                  !expired && remaining !== null && remaining <= 7 && 'font-semibold text-warning'
                )}
              >
                {validity}
              </p>
            ) : null}
          </div>
        </div>
      }
    />
  )
}
