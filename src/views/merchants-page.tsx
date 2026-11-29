'use client'

import Link from 'next/link'
import { Search, ChevronRight, Store } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ErrorState } from '@/components/shared/error-state'
import { EmptyState } from '@/components/shared/empty-state'
import { useI18n } from '@/i18n'
import { useReferenceData } from '@/hooks/use-reference-data'
import type { Merchant } from '@/types'

export function MerchantsPage() {
  const { t } = useI18n()
  const [search, setSearch] = useState('')

  const { merchants, loading, error } = useReferenceData()

  const filtered = useMemo(() => {
    if (!search) return merchants
    const q = search.toLowerCase()
    return merchants.filter((m) =>
      (m.name || '').toLowerCase().includes(q) ||
      (m.canonical_merchant || '').toLowerCase().includes(q) ||
      (m.category || '').toLowerCase().includes(q) ||
      (m.aliases || []).some((a) => a.toLowerCase().includes(q))
    )
  }, [merchants, search])

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-6">
        <h1 className="mb-6 text-xl font-bold tracking-tight">{t('merchants.title')}</h1>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Card key={i} className="h-28 animate-pulse bg-muted/50" />
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-6">
        <h1 className="mb-6 text-xl font-bold tracking-tight">{t('merchants.title')}</h1>
        <ErrorState onRetry={() => window.location.reload()} />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">{t('merchants.title')}</h1>
          <p className="text-sm text-muted-foreground">
            {t('merchants.subtitle', { count: merchants.length })}
          </p>
        </div>
      </div>

      <div className="relative mb-6 max-w-md">
        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('merchants.searchPlaceholder')}
          className="pl-9"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState title={t('merchants.noResults')} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((m) => (
            <MerchantCard key={m.canonical_merchant || m.name} merchant={m} />
          ))}
        </div>
      )}
    </div>
  )
}

function MerchantCard({ merchant }: { merchant: Merchant }) {
  const { t } = useI18n()
  const slug = merchant.canonical_merchant || merchant.name

  return (
    <Link href={`/merchants/${encodeURIComponent(slug)}`}>
      <Card className="group flex h-full flex-col justify-between p-4 transition-all duration-200 hover:border-primary/40 hover:shadow-md">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Store className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-foreground transition-colors group-hover:text-primary">
              {merchant.name}
            </p>
            {merchant.category && (
              <Badge variant="secondary" className="mt-1 text-[10px] font-normal">
                {merchant.category}
              </Badge>
            )}
          </div>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs text-muted-foreground">
          {merchant.offer_count != null && (
            <span className="font-medium text-foreground">
              {t('merchants.activeOffers', { count: merchant.offer_count ?? 0 })}
            </span>
          )}
          {merchant.banks && merchant.banks.length > 0 && (
            <span className="text-[11px] text-muted-foreground">
              {t('merchants.acrossBanks', { count: merchant.banks.length })}
            </span>
          )}
        </div>
      </Card>
    </Link>
  )
}
