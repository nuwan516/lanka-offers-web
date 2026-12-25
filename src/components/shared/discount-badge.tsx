'use client'

import { useI18n } from '@/i18n'
import { formatDiscount, getDiscountPresentation } from '@/lib/offers'
import { cn } from '@/lib/utils'
import type { Offer } from '@/types'

interface DiscountLabelProps {
  offer: Offer
  size?: 'sm' | 'md' | 'lg'
  className?: string
  /** Pill on card media, circular seal on detail, or text-only. */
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
          'inline-flex aspect-square flex-col items-center justify-center rounded-full bg-gradient-to-br from-accent to-[#eab308] text-center font-black tracking-tight text-accent-foreground badge-glow ring-4 ring-white/90 dark:ring-background',
          size === 'lg' ? 'size-[5.5rem] text-xs leading-tight sm:size-24 sm:text-sm' : 'size-14 text-[10px] leading-tight',
          className
        )}
        title={text}
      >
        <span className="max-w-[4.2rem] px-1 uppercase">{shortLabel}</span>
      </span>
    )
  }

  // Card sticker. A tilted gold price-tag with a hard offset shadow — the
  // Themu-style sticker — that flattens when the parent card is hovered. It
  // spells the discount out in words, in the bank's own qualifier, so a card
  // never reduces "Up to 35% off" to a bare "35% OFF".
  return (
    <span
      className={cn(
        'pointer-events-none absolute top-3 left-3 z-10 inline-flex max-w-[calc(100%-3.25rem)] -rotate-6 items-center rounded-full border-2 border-white/65 bg-accent px-3.5 py-1 font-display text-xs font-extrabold tracking-tight text-accent-foreground sticker-shadow transition-transform duration-300 ease-out group-hover:rotate-0',
        size === 'lg' && 'px-4 py-1.5 text-sm',
        size === 'sm' && 'px-2.5 py-0.5 text-[11px]',
        className
      )}
      title={text}
    >
      {text}
    </span>
  )
}
