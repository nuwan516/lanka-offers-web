import { SearchX } from 'lucide-react'

import { Button } from '@/components/ui/button'

interface EmptyStateProps {
  title: string
  hint?: string
  actionLabel?: string
  onAction?: () => void
}

export function EmptyState({ title, hint, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div
      role="status"
      className="surface-panel flex flex-col items-center justify-center gap-4 border-dashed px-6 py-14 text-center"
    >
      <span className="flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary">
        <SearchX className="size-6" aria-hidden="true" />
      </span>
      <div className="max-w-sm space-y-1.5">
        <p className="font-display text-lg font-bold text-foreground">{title}</p>
        {hint && <p className="text-sm leading-relaxed text-muted-foreground">{hint}</p>}
      </div>
      {actionLabel && onAction && (
        <Button variant="outline" size="sm" onClick={onAction} className="mt-1 rounded-full">
          {actionLabel}
        </Button>
      )}
    </div>
  )
}
