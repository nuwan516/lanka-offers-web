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
  badge,
  mediaFooter,
  eyebrow,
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
        'group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-card',
        'transition-[box-shadow,border-color] duration-200',
        'hover:border-primary/40 hover:shadow-elevated focus-within:border-primary/40',
        expired && 'opacity-70',
        className
      )}
    >
      <div className="relative overflow-hidden border-b border-border/70">
        {media}
        {badge}
        {mediaFooter}
        {onToggleSave ? (
          <button
            type="button"
            onClick={onToggleSave}
            aria-pressed={saved}
            aria-label={saved ? unsaveLabel : saveLabel}
            className="absolute top-3 right-3 z-10 inline-flex size-9 items-center justify-center rounded-md border border-border bg-card text-foreground transition-colors duration-200 hover:text-primary"
          >
            <Heart className={cn('size-4', saved && 'fill-primary text-primary')} />
          </button>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="space-y-2">
          {eyebrow}
          <div className="space-y-1">
            <h3 className="line-clamp-2 font-display text-base leading-snug font-bold text-foreground">
              <Link
                href={href}
                className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
              >
                {title}
              </Link>
            </h3>
            {subtitle ? (
              <p className="line-clamp-2 text-sm leading-5 text-muted-foreground">{subtitle}</p>
            ) : null}
          </div>
        </div>
        {meta ? <div className="border-t border-border/70 pt-3">{meta}</div> : null}
      </div>
    </article>
  )
}
