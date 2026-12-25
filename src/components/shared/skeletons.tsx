'use client'

import { Skeleton } from '@/components/ui/skeleton'
import { useI18n } from '@/i18n'
import { cn } from '@/lib/utils'

export function OfferCardSkeleton() {
  return (
    <div
      className="flex h-full flex-col overflow-hidden rounded-[1.375rem] border border-border/70 bg-card shadow-card"
      aria-hidden="true"
    >
      <div className="relative">
        <Skeleton className="aspect-[16/10] w-full rounded-none" />
        <Skeleton className="absolute top-3 left-3 h-6 w-20 rounded-full" />
        <Skeleton className="absolute top-3 right-3 size-9 rounded-full" />
        <Skeleton className="absolute bottom-3 left-3 h-5 w-24 rounded-full" />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start gap-3">
          <Skeleton className="size-8 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
        <div className="mt-auto space-y-2.5 border-t border-border/60 pt-3">
          <div className="flex items-center gap-2">
            <Skeleton className="h-3.5 w-3.5 rounded-full" />
            <Skeleton className="h-3.5 w-28" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-3.5 w-3.5 rounded-full" />
            <Skeleton className="h-3.5 w-24" />
          </div>
        </div>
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
          <Skeleton className="size-12 rounded-2xl" />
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

/** Mirrors the merchant directory card: avatar, name/category, footer counts. */
export function MerchantCardSkeleton() {
  return (
    <div
      className="flex h-full flex-col gap-3 rounded-2xl border border-border/70 bg-card p-4 shadow-card"
      aria-hidden="true"
    >
      <div className="flex items-start gap-3">
        <Skeleton className="size-14 rounded-2xl" />
        <div className="flex-1 space-y-2.5 pt-0.5">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      </div>
      <div className="mt-auto flex items-center justify-between border-t border-border/60 pt-3">
        <Skeleton className="h-4 w-1/2" />
        <div className="flex -space-x-2">
          <Skeleton className="size-7 rounded-full" />
          <Skeleton className="size-7 rounded-full" />
        </div>
      </div>
    </div>
  )
}

export function MerchantGridSkeleton({ count = 8 }: { count?: number }) {
  const { t } = useI18n()
  return (
    <div
      role="status"
      aria-busy="true"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      aria-label={t('common.loading')}
    >
      <span className="sr-only">{t('common.loading')}</span>
      {Array.from({ length: count }).map((_, i) => (
        <MerchantCardSkeleton key={i} />
      ))}
    </div>
  )
}

/** Mirrors the offer detail layout: breadcrumb, hero media, copy, sticky sidebar. */
export function OfferDetailSkeleton() {
  const { t } = useI18n()
  return (
    <div
      role="status"
      aria-busy="true"
      className="mx-auto w-full max-w-5xl space-y-4 px-4 py-6 sm:px-6 lg:py-8"
    >
      <span className="sr-only">{t('common.loading')}</span>
      <Skeleton className="h-5 w-32 rounded-full" aria-hidden="true" />
      <div
        className="relative overflow-hidden rounded-[1.5rem] border border-border/70 bg-card shadow-card"
        aria-hidden="true"
      >
        <Skeleton className="aspect-[16/9] w-full rounded-none sm:aspect-[21/9]" />
        <Skeleton className="absolute top-4 right-4 size-24 rounded-full" />
        <div className="space-y-3 p-5 sm:p-6">
          <Skeleton className="h-6 w-36 rounded-full" />
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-6 w-40" />
        </div>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18.5rem]">
        <div className="space-y-4">
          <Skeleton className="h-28 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
        </div>
        <Skeleton className="hidden h-64 w-full rounded-2xl lg:block" />
      </div>
    </div>
  )
}
