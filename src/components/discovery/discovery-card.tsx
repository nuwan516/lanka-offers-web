'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import { Heart } from 'lucide-react'

import { cn } from '@/lib/utils'

export interface DiscoveryCardProps {
  href: string
  title: string
  subtitle?: string | null
  media: ReactNode
  /** Top overlay (e.g. discount ribbon). */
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
        'group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-card',
        'transition-[transform,box-shadow,border-color] duration-200',
        'hover:-translate-y-1 hover:border-primary/30 hover:shadow-elevated focus-within:border-primary/40',
        expired && 'opacity-70',
        className
      )}
    >
      <div className="relative overflow-hidden">
        <div className="transition-transform duration-500 group-hover:scale-[1.03]">{media}</div>
        <div aria-hidden="true" className="media-shine" />
        {badge}
        {mediaFooter}
        {onToggleSave ? (
          <button
            type="button"
            onClick={onToggleSave}
            aria-pressed={saved}
            aria-label={saved ? unsaveLabel : saveLabel}
            className="absolute top-2.5 right-2.5 z-10 inline-flex size-9 items-center justify-center rounded-full bg-card/95 text-muted-foreground shadow-sm backdrop-blur-sm transition-colors hover:bg-card hover:text-primary"
          >
            <Heart className={cn('size-4', saved && 'fill-current text-primary')} />
          </button>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        {eyebrow}
        <div className="min-w-0 space-y-1">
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
        <div className="mt-auto space-y-2.5 border-t border-border/70 pt-3">
          {meta}
          {footer}
          {action ? <div className="relative z-10 pt-0.5">{action}</div> : null}
        </div>
      </div>
    </article>
  )
}
