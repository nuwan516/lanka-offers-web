'use client'

import Link from 'next/link'
import { Search, ChevronRight, X } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ErrorState } from '@/components/shared/error-state'
import { EmptyState } from '@/components/shared/empty-state'
import { BankBadge } from '@/components/shared/bank-badge'
import { useI18n } from '@/i18n'
import { useReferenceData } from '@/hooks/use-reference-data'
import { isUsableLogoUrl } from '@/lib/banks'
import type { Merchant } from '@/types'

export function MerchantsPage() {
  const { t } = useI18n()
  const [search, setSearch] = useState('')

  const { merchants, banks, loading, error } = useReferenceData()

  const bankLogoByCode = useMemo(() => {
    const map = new Map<string, string | null>()
    for (const b of banks) {
      const code = (b.code || '').toLowerCase()
      if (!code) continue
      map.set(code, b.logo_url ?? b.logoUrl ?? null)
    }
    return map
  }, [banks])

  const filtered = useMemo(() => {
    if (!search) return merchants
    const q = search.toLowerCase()
    return merchants.filter(
      (m) =>
        (m.name || '').toLowerCase().includes(q) ||
        (m.canonical_merchant || '').toLowerCase().includes(q) ||
        (m.category || '').toLowerCase().includes(q) ||
        (m.aliases || []).some((a) => a.toLowerCase().includes(q))
    )
  }, [merchants, search])

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 motion-safe:animate-in motion-safe:fade-in sm:px-6 lg:px-8 lg:py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t('merchants.title')}</h1>
        <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">
          {loading
            ? t('common.loading')
            : search
              ? t('merchants.filtered', { count: filtered.length, total: merchants.length })
              : t('merchants.subtitle', { count: merchants.length })}
        </p>
      </div>

      <div className="relative mb-6 max-w-md" role="search">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('merchants.searchPlaceholder')}
          aria-label={t('merchants.searchPlaceholder')}
          className="h-11 rounded-xl bg-card pr-10 pl-9"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch('')}
            className="absolute top-1/2 right-2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label={t('search.clear')}
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-busy="true">
          {Array.from({ length: 8 }).map((_, i) => (
            <Card key={i} className="h-28 animate-pulse bg-muted/40" />
          ))}
        </div>
      ) : error ? (
        <ErrorState onRetry={() => window.location.reload()} />
      ) : filtered.length === 0 ? (
        <EmptyState title={t('merchants.noResults')} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((m) => (
            <MerchantCard
              key={m.id || m.slug || m.canonical_merchant || m.name}
              merchant={m}
              bankLogoByCode={bankLogoByCode}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function MerchantAvatar({ merchant }: { merchant: Merchant }) {
  const src =
    (isUsableLogoUrl(merchant.logo_url) && merchant.logo_url) ||
    (isUsableLogoUrl(merchant.cover_image_url) && merchant.cover_image_url) ||
    null
  const [broken, setBroken] = useState(false)

  if (!src || broken) {
    const initial = (merchant.name || '?').trim().charAt(0).toUpperCase()
    return (
      <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary-strong font-display text-lg font-extrabold text-primary-foreground shadow-sm">
        {initial}
      </div>
    )
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      className="size-12 shrink-0 rounded-xl bg-muted object-cover ring-1 ring-border/80"
      onError={() => setBroken(true)}
    />
  )
}

function MerchantCard({
  merchant,
  bankLogoByCode,
}: {
  merchant: Merchant
  bankLogoByCode: Map<string, string | null>
}) {
  const { t } = useI18n()
  const slug = merchant.slug || merchant.canonical_merchant || merchant.name
  const bankCodes = merchant.banks ?? []

  return (
    <Link href={`/merchants/${encodeURIComponent(slug)}`}>
      <Card className="group relative flex h-full flex-col justify-between overflow-hidden p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-elevated">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-primary via-[#ea580c] to-accent opacity-0 transition-opacity duration-200 group-hover:opacity-100"
        />
        <div className="flex items-start gap-3">
          <MerchantAvatar merchant={merchant} />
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
          <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-primary" />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3 text-xs text-muted-foreground">
          {merchant.offer_count != null && (
            <span className="font-semibold text-foreground">
              {t('merchants.activeOffers', { count: merchant.offer_count ?? 0 })}
            </span>
          )}
          {bankCodes.length > 0 ? (
            <span className="inline-flex max-w-[55%] flex-wrap items-center justify-end gap-1">
              {bankCodes.slice(0, 4).map((code) => (
                <BankBadge
                  key={code}
                  bankName={code}
                  logoUrl={bankLogoByCode.get(code.toLowerCase())}
                  compact
                />
              ))}
              {bankCodes.length > 4 ? (
                <span className="rounded-full border border-border/80 bg-muted/50 px-1.5 py-0.5 text-[11px] font-semibold">
                  +{bankCodes.length - 4}
                </span>
              ) : null}
            </span>
          ) : null}
        </div>
      </Card>
    </Link>
  )
}
