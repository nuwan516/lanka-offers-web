import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

interface PageHeaderProps {
  id?: string
  eyebrow?: string
  title: string
  subtitle?: ReactNode
  /** Right-hand controls (view toggle, sort, primary action). */
  actions?: ReactNode
  className?: string
}

/** Page title band with the soft brand wash; `subtitle` may be live text (result counts). */
export function PageHeader({ id, eyebrow, title, subtitle, actions, className }: PageHeaderProps) {
  return (
    <header className={cn('page-hero p-5 sm:p-7', className)}>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 space-y-1.5">
          {eyebrow ? <p className="eyebrow-label">{eyebrow}</p> : null}
          <h1 id={id} className="font-display text-2xl font-extrabold tracking-tight text-balance sm:text-3xl lg:text-4xl">
            {title}
          </h1>
          {subtitle ? <div className="max-w-2xl text-sm text-pretty text-muted-foreground sm:text-base">{subtitle}</div> : null}
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </header>
  )
}
