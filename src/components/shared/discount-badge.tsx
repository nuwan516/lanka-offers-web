'use client'

import { useI18n } from '@/i18n'
import { formatDiscount, getDiscountPresentation } from '@/lib/offers'
import { cn } from '@/lib/utils'
import type { Offer } from '@/types'

interface DiscountLabelProps {
  offer: Offer
  size?: 'sm' | 'md' | 'lg'
  className?: string
  /** Circular yellow badge (cards) vs text-only (detail / nearby). */
  variant?: 'badge' | 'text'
}

/**
 * Renders the discount exactly as the source states it: "Up to 30% off" only
 * when the bank's own wording says "up to", otherwise "30% off".
 */
export function DiscountLabel({
  offer,
  size = 'md',
  className,
  variant = 'badge',
}: DiscountLabelProps) {
  const { t } = useI18n()
  const discount = getDiscountPresentation(offer)
  if (!discount) return null

  const text = t(discount.isUpTo ? 'offer.discountUpTo' : 'offer.discountFixed', {
    value: discount.value,
  })

  if (variant === 'text') {
    return (
      <p
        className={cn(
          'font-semibold tracking-tight text-primary',
          size === 'lg' ? 'text-3xl' : 'text-xl',
          className
        )}
      >
        {text}
      </p>
    )
  }

  const compact = formatDiscount(offer.discount_percentage)
  const circleLabel = discount.isUpTo
    ? t('offer.discountBadgeUpTo', { value: compact ?? discount.value })
    : t('offer.discountBadge', { value: compact ?? discount.value })

  return (
    <span
      className={cn(
        'inline-flex aspect-square flex-col items-center justify-center rounded-full bg-accent text-center font-black tracking-tight text-primary-strong shadow-[0_6px_16px_rgb(185_28_28/20%)] ring-2 ring-white/90',
        size === 'lg' ? 'size-16 text-[11px] leading-tight' : 'size-14 text-[10px] leading-tight',
        className
      )}
      title={text}
    >
      <span className="max-w-[3.4rem] px-1 uppercase">{circleLabel}</span>
    </span>
  )
}
