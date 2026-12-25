'use client'

import Link from 'next/link'
import { ArrowRight, Sparkles } from 'lucide-react'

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

/** Section title row: gold-starred eyebrow, oversized display heading, pill action. */
export function SectionHeader({ id, title, eyebrow, actionLabel, actionHref, className }: SectionHeaderProps) {
  return (
    <div className={cn('flex flex-wrap items-end justify-between gap-x-4 gap-y-2', className)}>
      <div className="min-w-0 space-y-1.5">
        {eyebrow ? (
          <p className="eyebrow-label">
            <Sparkles className="size-3.5 text-accent" aria-hidden="true" />
            {eyebrow}
          </p>
        ) : null}
        <h2 id={id} className="font-display text-2xl font-extrabold tracking-tight text-balance sm:text-3xl">
          {title}
        </h2>
      </div>
      {actionLabel && actionHref ? (
        <Button
          variant="outline"
          size="sm"
          asChild
          className="group/action shrink-0 rounded-full"
        >
          <Link href={actionHref}>
            {actionLabel}
            <ArrowRight
              className="size-3.5 transition-transform duration-200 group-hover/action:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </Button>
      ) : null}
    </div>
  )
}
