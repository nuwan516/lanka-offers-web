'use client'

import { Percent } from 'lucide-react'
import { useState } from 'react'

import { BankMonogram } from '@/components/shared/bank-badge'
import { resolveOfferCardBadge } from '@/lib/offer-badge'
import { getBankInfo, getBankName, isUsableLogoUrl, resolveBankLogoSrc } from '@/lib/banks'
import { cn } from '@/lib/utils'
import type { Offer } from '@/types'
import { getMerchantName } from '@/lib/offers'

interface OfferEntityBadgeProps {
  offer: Offer
  className?: string
  /** When true, show label text beside the mark (detail). Cards use mark-only. */
  showLabel?: boolean
}

export function OfferEntityBadge({ offer, className, showLabel = false }: OfferEntityBadgeProps) {
  const merchantName = getMerchantName(offer)
  const bankInfo = getBankInfo(offer.bank)
  const bankLogo = resolveBankLogoSrc(offer.bank, offer.bank_logo_url)
  const badge = resolveOfferCardBadge({
    merchantLogoUrl: isUsableLogoUrl(offer.merchant_logo_url) ? offer.merchant_logo_url : null,
    merchantName,
    bankLogoUrl: bankLogo,
    bankCode: offer.bank,
    bankName: getBankName(offer.bank),
  })
  const [broken, setBroken] = useState(false)

  const mark =
    badge.logoUrl && !broken ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={badge.logoUrl}
        alt=""
        className="size-6 rounded-md object-contain"
        onError={() => setBroken(true)}
      />
    ) : badge.kind === 'bank' || broken ? (
      <BankMonogram bankName={badge.bankCode || offer.bank || ''} className="h-5 min-w-8" />
    ) : (
      <span
        aria-hidden="true"
        className="inline-flex size-6 items-center justify-center rounded-full bg-primary-soft text-primary"
      >
        <Percent className="size-3.5" />
      </span>
    )

  return (
    <span
      className={cn(
        'inline-flex min-w-0 max-w-full shrink-0 items-center gap-1.5 rounded-full bg-muted',
        // Cards show a compact mark-only tile; the detail page adds a text label.
        showLabel ? 'py-1 pr-2.5 pl-1 text-xs text-muted-foreground' : 'p-1',
        className
      )}
    >
      {mark}
      {showLabel ? (
        <span className="truncate font-medium text-foreground/80">
          {badge.kind === 'bank' ? bankInfo?.name ?? badge.label : badge.label}
        </span>
      ) : null}
    </span>
  )
}
