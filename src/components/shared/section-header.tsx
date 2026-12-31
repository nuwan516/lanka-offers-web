'use client'

import Link from 'next/link'

import { cn } from '@/lib/utils'

interface SectionHeaderProps {
  /** Stable id for the heading, so a section can be labelled by it. */
  id?: string
  title: string
  /** "View all"-style trailing action. */
  actionLabel?: string
  actionHref?: string
  className?: string
}

/** Section title row: heading, trailing link. */
export function SectionHeader({ id, title, actionLabel, actionHref, className }: SectionHeaderProps) {
  return (
    <div className={cn('flex items-end justify-between gap-3', className)}>
      <h2 id={id} className="min-w-0 font-display text-xl font-bold tracking-tight text-balance sm:text-2xl">
        {title}
      </h2>
      {actionLabel && actionHref ? (
        <Link
          href={actionHref}
          className="shrink-0 text-sm font-semibold text-primary underline-offset-4 hover:underline"
        >
          {actionLabel}
        </Link>
      ) : null}
    </div>
  )
}
