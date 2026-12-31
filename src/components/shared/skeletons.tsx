'use client'

import { Skeleton } from '@/components/ui/skeleton'
import { useI18n } from '@/i18n'
import { cn } from '@/lib/utils'

export function OfferCardSkeleton() {
  return (
    <div className="flex h-full overflow-hidden rounded-lg border border-border bg-card sm:flex-col" aria-hidden="true">
      <Skeleton className="w-28 shrink-0 rounded-none sm:aspect-[16/10] sm:w-full" />
      <div className="flex flex-1 flex-col gap-2.5 p-3.5 sm:p-4">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="mt-2 h-4 w-1/2" />
      </div>
    </div>
  )
}

export function OfferGridSkeleton({ count = 6, className }: { count?: number; className?: string }) {
  const { t } = useI18n()
  return (
    <div
      role="status"
      aria-busy="true"
      className={cn('grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4', className)}
    >
      <span className="sr-only">{t('common.loading')}</span>
      {Array.from({ length: count }).map((_, i) => (
        <OfferCardSkeleton key={i} />
      ))}
    </div>
  )
}

export function OfferListSkeleton({ count = 4 }: { count?: number }) {
  const { t } = useI18n()
  return (
    <div role="status" aria-busy="true" className="space-y-3">
      <span className="sr-only">{t('common.loading')}</span>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="surface-panel flex gap-4 p-4" aria-hidden="true">
          <Skeleton className="size-12" />
          <div className="flex-1 space-y-2.5">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  )
}
