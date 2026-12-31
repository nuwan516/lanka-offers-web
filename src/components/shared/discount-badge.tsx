'use client'

import { useI18n } from '@/i18n'
import { getDiscountPresentation, getZeroInterestMonths } from '@/lib/offers'
import { cn } from '@/lib/utils'
import type { Offer } from '@/types'

interface DiscountLabelProps {
  offer: Offer
  size?: 'md' | 'lg'
  className?: string
}

/**
 * The offer's headline benefit, exactly as the source states it: "Up to 30% off"
 * only when the bank says "up to", otherwise "30% off". Offers without a discount
 * show their 0% instalment plan instead, if the bank states one.
 */
export function DiscountLabel({ offer, size = 'md', className }: DiscountLabelProps) {
  const { t } = useI18n()
  const discount = getDiscountPresentation(offer)
  const months = getZeroInterestMonths(offer)

  let text: string
  if (discount) {
    text = t(discount.isUpTo ? 'offer.discountUpTo' : 'offer.discountFixed', { value: discount.value })
  } else if (months.length > 0) {
    text = t(months.length > 1 ? 'offer.zeroInstalmentsUpTo' : 'offer.zeroInstalments', {
      months: months[months.length - 1],
    })
  } else {
    return null
  }

  return (
    <p
      className={cn(
        'font-display font-bold tracking-tight text-balance text-primary',
        size === 'lg' ? 'text-3xl sm:text-4xl' : 'text-lg leading-snug',
        className
      )}
    >
      {text}
    </p>
  )
}
