'use client'

import type { ReactNode } from 'react'
import { Heart } from 'lucide-react'
import Link from 'next/link'

import { cn } from '@/lib/utils'

export interface DiscoveryCardProps {
  href: string
  title: string
  subtitle?: string | null
  media: ReactNode
  /** First line (e.g. the bank). */
  eyebrow?: ReactNode
  /** Above the title (e.g. the discount). */
  headline?: ReactNode
  /** Facts under the title. */
  meta?: ReactNode
  saved?: boolean
  onToggleSave?: () => void
  saveLabel?: string
  unsaveLabel?: string
  expired?: boolean
  className?: string
}

/**
 * Content-agnostic discovery card shell. Bank offers use OfferCard on top of this;
 * Events/Places/Businesses can reuse the same layout later.
 *
 * The heading link is stretched over the whole card, so the card itself is the
 * click target. Other controls inside opt back in with `relative z-10`.
 */
export function DiscoveryCard({
  href,
  title,
  subtitle,
  media,
  eyebrow,
  headline,
  meta,
  saved,
  onToggleSave,
  saveLabel,
  unsaveLabel,
  expired,
  className,
}: DiscoveryCardProps) {
  return (
    <article
      className={cn(
        'fade-in relative flex h-full overflow-hidden rounded-lg border border-border bg-card sm:flex-col',
        'transition-colors duration-200 hover:border-foreground/30 focus-within:border-foreground/30',
        expired && 'opacity-70',
        className
      )}
    >
      {/* Phones: picture beside the text, so several offers fit on one screen. */}
      <div className="w-28 shrink-0 border-r border-border sm:w-auto sm:border-r-0 sm:border-b">{media}</div>

      <div className="flex min-w-0 flex-1 flex-col p-3.5 sm:p-4">
        <div className="space-y-1">
          <div className="pr-9 sm:pr-0">{eyebrow}</div>
          {headline}
          <h3 className="line-clamp-2 font-display text-base leading-snug font-bold text-foreground">
            <Link
              href={href}
              className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
            >
              {title}
            </Link>
          </h3>
          {subtitle ? <p className="line-clamp-2 text-sm leading-5 text-muted-foreground">{subtitle}</p> : null}
        </div>
        {meta}
      </div>

      {onToggleSave ? (
        <button
          type="button"
          onClick={onToggleSave}
          aria-pressed={saved}
          aria-label={saved ? unsaveLabel : saveLabel}
          className="absolute top-1.5 right-1.5 z-10 inline-flex size-9 cursor-pointer items-center justify-center rounded-md bg-card text-muted-foreground transition-[color,transform] duration-200 hover:text-primary active:scale-90 sm:top-2 sm:right-2"
        >
          <Heart className={cn('size-[1.125rem] transition-colors', saved && 'fill-primary text-primary')} aria-hidden="true" />
        </button>
      ) : null}
    </article>
  )
}
