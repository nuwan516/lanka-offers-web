'use client'

import { useI18n } from '@/i18n'
import { formatDiscount, getDiscountPresentation } from '@/lib/offers'
import { cn } from '@/lib/utils'
import type { Offer } from '@/types'

interface DiscountLabelProps {
  offer: Offer
  size?: 'sm' | 'md' | 'lg'
  className?: string
  /** Ribbon on cards, circular seal on detail, or text-only. */
  variant?: 'ribbon' | 'badge' | 'text'
}

/**
 * Renders the discount exactly as the source states it: "Up to 30% off" only
 * when the bank's own wording / API qualifier says "up to", otherwise "30% off".
 */
export function DiscountLabel({
  offer,
  size = 'md',
  className,
  variant = 'ribbon',
}: DiscountLabelProps) {
  const { t } = useI18n()
  const discount = getDiscountPresentation(offer)
  if (!discount) return null

  const text = t(discount.isUpTo ? 'offer.discountUpTo' : 'offer.discountFixed', {
    value: discount.value,
  })
  const compact = formatDiscount(offer.discount_percentage)
  const shortLabel = discount.isUpTo
    ? t('offer.discountBadgeUpTo', { value: compact ?? discount.value })
    : t('offer.discountBadge', { value: compact ?? discount.value })

  if (variant === 'text') {
    return (
      <p
        className={cn(
          'font-display font-extrabold tracking-tight text-primary',
          size === 'lg' ? 'text-3xl sm:text-4xl' : 'text-xl',
          className
        )}
      >
        {text}
      </p>
    )
  }

  if (variant === 'badge') {
    return (
      <span
        className={cn(
          'inline-flex aspect-square flex-col items-center justify-center rounded-full bg-gradient-to-br from-accent to-[#eab308] text-center font-black tracking-tight text-accent-foreground shadow-elevated ring-4 ring-white/90',
          size === 'lg' ? 'size-[5.5rem] text-xs leading-tight sm:size-24 sm:text-sm' : 'size-14 text-[10px] leading-tight',
          className
        )}
        title={text}
      >
        <span className="max-w-[4.2rem] px-1 uppercase">{shortLabel}</span>
      </span>
    )
  }

  // Ribbon — primary card treatment from the design concepts
  return (
    <span
      className={cn(
        'pointer-events-none absolute top-0 left-0 z-10 inline-flex items-center rounded-br-2xl rounded-tl-[1.15rem] bg-gradient-to-r from-primary to-primary-strong px-3 py-1.5 font-display text-[11px] font-extrabold tracking-wide text-primary-foreground uppercase shadow-elevated',
        'after:absolute after:right-0 after:bottom-0 after:left-0 after:h-0.5 after:bg-gradient-to-r after:from-transparent after:via-accent/80 after:to-accent',
        size === 'lg' && 'px-4 py-2 text-sm',
        size === 'sm' && 'px-2.5 py-1 text-[10px]',
        className
      )}
      title={text}
    >
      {shortLabel}
    </span>
  )
}
