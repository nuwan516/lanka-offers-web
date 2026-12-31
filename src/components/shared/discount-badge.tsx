'use client'

import { useI18n } from '@/i18n'
import { getDiscountPresentation, getZeroInterestMonths } from '@/lib/offers'
import { cn } from '@/lib/utils'
import type { Offer } from '@/types'

interface DiscountLabelProps {
  offer: Offer
  size?: 'md' | 'lg'
  className?: string
  /** Corner tag on card media, or text only. */
  variant?: 'ribbon' | 'text'
}

/**
 * The offer's headline benefit, exactly as the source states it: "Up to 30% off"
 * only when the bank says "up to", otherwise "30% off". Offers without a discount
 * show their 0% instalment plan instead, if the bank states one.
 */
export function DiscountLabel({ offer, size = 'md', className, variant = 'ribbon' }: DiscountLabelProps) {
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

  if (variant === 'text') {
    return (
      <p
        className={cn(
          'font-display font-extrabold tracking-tight text-balance text-primary',
          size === 'lg' ? 'text-3xl sm:text-4xl' : 'text-xl',
          className
        )}
      >
        {text}
      </p>
    )
  }

  return (
    <span
      className={cn(
        'pointer-events-none absolute top-0 left-0 z-10 max-w-[calc(100%-3.5rem)] rounded-br-md bg-primary-fill px-3 py-1.5 font-display text-[13px] font-bold text-primary-fill-foreground',
        className
      )}
    >
      {text}
    </span>
  )
}
