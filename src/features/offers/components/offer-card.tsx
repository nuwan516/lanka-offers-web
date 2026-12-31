'use client'

import { Calendar, CreditCard, Globe, MapPin, Percent, Wallet, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { DiscoveryCard } from '@/components/discovery/discovery-card'
import { BankBadge } from '@/components/shared/bank-badge'
import { CategoryPillBadge } from '@/components/shared/category-badge'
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
  // Without a discount the instalment plan is already the headline on the image.
  const instalmentMonths = getDiscountPresentation(offer) ? getZeroInterestMonths(offer) : []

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
      media={<OfferImage imageUrl={offer.image_url} alt={`${merchant} promotion`} />}
      badge={<DiscountLabel offer={offer} />}
      mediaFooter={
        offer.category ? (
          <CategoryPillBadge category={offer.category} className="absolute bottom-2 left-2 z-10 max-w-[75%]" />
        ) : null
      }
      eyebrow={offer.bank ? <BankBadge bankName={offer.bank} logoUrl={offer.bank_logo_url} /> : null}
      meta={
        <ul className="space-y-1.5 text-[13px] leading-5 text-muted-foreground">
          {instalmentMonths.length > 0 ? (
            <Fact icon={Percent}>{t('offer.zeroMonths', { months: instalmentMonths.join(', ') })}</Fact>
          ) : null}
          {minSpend ? (
            <Fact icon={Wallet}>
              {t('offer.minSpend')} {minSpend}
            </Fact>
          ) : null}
          {cards.length > 0 ? <Fact icon={CreditCard}>{cards.join(', ')}</Fact> : null}
          {hasDistance ? (
            <Fact icon={MapPin} className="font-semibold text-primary">
              {formatDistance(offer.distance_km as number)}
            </Fact>
          ) : locationLabel ? (
            <Fact icon={locationLabel.isOnline ? Globe : MapPin}>
              {areaOnly ? t('location.areaOnly', { area: areaOnly }) : locationLabel.text}
            </Fact>
          ) : null}
          {validity ? (
            <Fact
              icon={Calendar}
              className={cn(
                expired && 'font-semibold text-destructive',
                !expired && remaining !== null && remaining <= 7 && 'font-semibold text-warning'
              )}
            >
              {validity}
            </Fact>
          ) : null}
        </ul>
      }
    />
  )
}

function Fact({ icon: Icon, className, children }: { icon: LucideIcon; className?: string; children: ReactNode }) {
  return (
    <li className={cn('flex items-start gap-2', className)}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span className="line-clamp-2 min-w-0">{children}</span>
    </li>
  )
}
