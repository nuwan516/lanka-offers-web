'use client'

import { SearchX, type LucideIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface EmptyStateProps {
  title: string
  hint?: string
  actionLabel?: string
  onAction?: () => void
  /** Optional icon for the tile; defaults to the "nothing found" magnifier. */
  icon?: LucideIcon
}

/**
 * Friendly empty state: warm brand tile, clear title, hint and optional action.
 * Decorative dots are aria-hidden; the panel itself is announced as a status.
 */
export function EmptyState({ title, hint, actionLabel, onAction, icon: Icon = SearchX }: EmptyStateProps) {
  return (
    <div
      role="status"
      className="relative overflow-hidden rounded-[1.375rem] border border-dashed border-border bg-surface/40 px-6 py-14 text-center"
    >
      {/* Soft brand wash so the panel feels intentional, not like an error. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 left-1/2 size-64 -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,var(--primary-soft),transparent)] opacity-70 blur-2xl"
      />
      <div className="relative flex flex-col items-center justify-center gap-4">
        <span className="relative inline-flex size-16 items-center justify-center">
          <span
            aria-hidden="true"
            className={cn(
              'absolute inset-0 rounded-[1.25rem] bg-gradient-to-br from-primary-soft to-accent-soft rotate-3',
              'ring-1 ring-border/60'
            )}
          />
          <Icon className="relative size-7 text-primary" aria-hidden="true" />
        </span>
        <div className="max-w-sm space-y-1.5">
          <p className="font-display text-lg font-bold text-foreground">{title}</p>
          {hint && <p className="text-sm leading-relaxed text-muted-foreground">{hint}</p>}
        </div>
        {actionLabel && onAction && (
          <Button variant="outline" size="sm" onClick={onAction} className="press mt-1 rounded-full">
            {actionLabel}
          </Button>
        )}
      </div>
    </div>
  )
}
