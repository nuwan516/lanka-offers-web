'use client'

import type { ReactNode } from 'react'
import { ArrowRight, Heart } from 'lucide-react'
import Link from 'next/link'

import { cn } from '@/lib/utils'

export interface DiscoveryCardProps {
  href: string
  title: string
  subtitle?: string | null
  media: ReactNode
  /** Top overlay (e.g. discount pill). */
  badge?: ReactNode
  /** Bottom-left overlay on media (e.g. category chip). */
  mediaFooter?: ReactNode
  /** Below media, above title (e.g. bank badge). */
  eyebrow?: ReactNode
  meta?: ReactNode
  footer?: ReactNode
  /** Optional primary CTA under the card body (e.g. View offer). */
  action?: ReactNode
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
  badge,
  mediaFooter,
  eyebrow,
  meta,
  footer,
  action,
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
        'group relative flex h-full flex-col overflow-hidden rounded-[1.375rem] border border-border/70 bg-card shadow-card',
        'transition-[transform,box-shadow,border-color] duration-300 ease-out',
        'hover:-translate-y-1 hover:border-primary/30 hover:shadow-elevated focus-within:border-primary/40 focus-within:ring-2 focus-within:ring-ring/25',
        expired && 'opacity-70',
        className
      )}
    >
      <div className="relative overflow-hidden">
        <div className="transition-transform duration-500 ease-out group-hover:scale-[1.04]">{media}</div>
        <div
          aria-hidden="true"
          className="media-scrim-top pointer-events-none absolute inset-x-0 top-0 h-14"
        />
        <div aria-hidden="true" className="media-shine" />
        {badge}
        {mediaFooter}
        {onToggleSave ? (
          <button
            type="button"
            onClick={onToggleSave}
            aria-pressed={saved}
            aria-label={saved ? unsaveLabel : saveLabel}
            className="press absolute top-3 right-3 z-10 inline-flex size-9 items-center justify-center rounded-full bg-background/85 text-foreground shadow-sm backdrop-blur-md hover:scale-105 hover:bg-background hover:text-primary"
          >
            <Heart
              className={cn('size-4 transition-transform duration-200', saved && 'fill-primary text-primary scale-110')}
            />
          </button>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start gap-3">
          {eyebrow ? <div className="pt-0.5">{eyebrow}</div> : null}
          <div className="min-w-0 flex-1 space-y-1">
            <h3 className="truncate font-display text-base font-bold tracking-tight text-foreground">
              <Link
                href={href}
                className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
              >
                {title}
              </Link>
            </h3>
            {subtitle ? (
              <p className="line-clamp-2 min-h-10 text-sm leading-5 text-muted-foreground">{subtitle}</p>
            ) : null}
          </div>
        </div>
        <div className="mt-auto space-y-2.5 border-t border-border/60 pt-3">
          {meta}
          {footer}
          {action ? <div className="relative z-10 pt-0.5">{action}</div> : null}
        </div>
      </div>
    </article>
  )
}
