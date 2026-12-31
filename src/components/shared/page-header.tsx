import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

interface PageHeaderProps {
  id?: string
  title: ReactNode
  subtitle?: ReactNode
  /** Right-hand controls (view toggle, sort, primary action). */
  actions?: ReactNode
  className?: string
}

/** Page title row; `subtitle` may be live text (result counts). */
export function PageHeader({ id, title, subtitle, actions, className }: PageHeaderProps) {
  return (
    <header
      className={cn(
        'flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between',
        className
      )}
    >
      <div className="min-w-0 space-y-1">
        <h1 id={id} className="font-display text-3xl font-bold tracking-tight text-balance sm:text-4xl">
          {title}
        </h1>
        {subtitle ? <div className="max-w-2xl text-sm text-pretty text-muted-foreground sm:text-base">{subtitle}</div> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  )
}
