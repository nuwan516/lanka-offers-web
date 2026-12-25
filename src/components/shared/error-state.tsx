'use client'

import { AlertCircle, RotateCw } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { useI18n } from '@/i18n'

interface ErrorStateProps {
  title?: string
  hint?: string
  onRetry?: () => void
}

/** Error state with the same warm tile language as EmptyState, in error tones. */
export function ErrorState({ title, hint, onRetry }: ErrorStateProps) {
  const { t } = useI18n()

  return (
    <div
      role="alert"
      className="relative overflow-hidden rounded-[1.375rem] border border-destructive/20 bg-surface/40 px-6 py-12 text-center"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 left-1/2 size-64 -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,var(--destructive-soft,var(--destructive)),transparent)] opacity-20 blur-2xl"
      />
      <div className="relative flex flex-col items-center justify-center gap-3">
        <span className="relative inline-flex size-14 items-center justify-center">
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-[1.125rem] bg-destructive/10 ring-1 ring-destructive/20 -rotate-3"
          />
          <AlertCircle className="relative size-6 text-destructive" aria-hidden="true" />
        </span>
        <div className="max-w-sm space-y-1">
          <p className="font-medium text-foreground">{title || t('common.error')}</p>
          <p className="text-sm text-muted-foreground">{hint || t('common.errorHint')}</p>
        </div>
        {onRetry && (
          <Button variant="outline" size="sm" onClick={onRetry} className="press mt-1 rounded-full">
            <RotateCw className="size-3.5" />
            {t('common.retry')}
          </Button>
        )}
      </div>
    </div>
  )
}
