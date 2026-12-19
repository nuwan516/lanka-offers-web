'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface SectionHeaderProps {
  /** Stable id for the heading, so a section can be labelled by it. */
  id?: string
  title: string
  eyebrow?: string
  /** "View all"-style trailing action. */
  actionLabel?: string
  actionHref?: string
  className?: string
}

/** Section title row: optional eyebrow, heading, trailing link. */
export function SectionHeader({ id, title, eyebrow, actionLabel, actionHref, className }: SectionHeaderProps) {
  return (
    <div className={cn('flex items-end justify-between gap-3', className)}>
      <div className="min-w-0 space-y-1">
        {eyebrow ? <p className="eyebrow-label">{eyebrow}</p> : null}
        <h2 id={id} className="font-display text-xl font-extrabold tracking-tight text-balance sm:text-2xl">
          {title}
        </h2>
      </div>
      {actionLabel && actionHref ? (
        <Button variant="ghost" size="sm" asChild className="shrink-0 text-primary hover:bg-primary-soft hover:text-primary">
          <Link href={actionHref}>
            {actionLabel}
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </Button>
      ) : null}
    </div>
  )
}
