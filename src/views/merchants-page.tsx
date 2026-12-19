'use client'

import Link from 'next/link'
import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ErrorState } from '@/components/shared/error-state'
import { EmptyState } from '@/components/shared/empty-state'
import { SearchInput } from '@/components/shared/search-input'
import { PageHeader } from '@/components/shared/page-header'
import { useI18n } from '@/i18n'
import { useReferenceData } from '@/hooks/use-reference-data'
import { bankTone, getBankInfo, isUsableLogoUrl, resolveBankLogoSrc } from '@/lib/banks'
import { cn } from '@/lib/utils'
import type { Merchant } from '@/types'

/** Rendered per page, so a directory with hundreds of merchants stays light. */
const PAGE_SIZE = 24
const MAX_CATEGORY_CHIPS = 16
const MAX_BANK_MARKS = 4

type Paging = { filterKey: string; pages: number }

export function MerchantsPage() {
  const { t } = useI18n()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<string | null>(null)
  // Pages are keyed to the active filter, so changing a search or category starts from page one.
  const [paging, setPaging] = useState<Paging>({ filterKey: '', pages: 1 })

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

  // Busiest categories first; only shown when there is a real choice to make.
  const categories = useMemo(() => {
    const counts = new Map<string, number>()
    for (const m of merchants) {
      const c = m.category?.trim()
      if (c) counts.set(c, (counts.get(c) ?? 0) + 1)
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, MAX_CATEGORY_CHIPS)
      .map(([name]) => name)
  }, [merchants])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return merchants.filter((m) => {
      if (category && m.category !== category) return false
      if (!q) return true
      return (
        (m.name || '').toLowerCase().includes(q) ||
        (m.canonical_merchant || '').toLowerCase().includes(q) ||
        (m.category || '').toLowerCase().includes(q) ||
        (m.aliases || []).some((a) => a.toLowerCase().includes(q))
      )
    })
  }, [merchants, search, category])

  const filterKey = `${search.trim()}\u0000${category ?? ''}`
  const pages = paging.filterKey === filterKey ? paging.pages : 1
  const visible = filtered.slice(0, pages * PAGE_SIZE)
  const isFiltered = Boolean(search.trim() || category)

  return (
    <div className="container-page space-y-6 py-6 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-500 lg:py-8">
      <PageHeader
        eyebrow={t('home.eyebrow')}
        title={t('merchants.title')}
        subtitle={
          <span aria-live="polite">
            {loading
              ? t('common.loading')
              : isFiltered
                ? t('merchants.filtered', { count: filtered.length, total: merchants.length })
                : t('merchants.subtitle', { count: merchants.length })}
          </span>
        }
      />

      <section aria-label={t('merchants.title')} className="surface-panel space-y-4 p-4 sm:p-5">
        <div role="search">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={t('merchants.searchPlaceholder')}
            ariaLabel={t('merchants.searchPlaceholder')}
          />
        </div>
        {categories.length > 1 ? (
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:-mx-5 sm:px-5">
            <CategoryChip active={category === null} onClick={() => setCategory(null)}>
              {t('filters.allCategories')}
            </CategoryChip>
            {categories.map((c) => (
              <CategoryChip key={c} active={category === c} onClick={() => setCategory(c)}>
                {c}
              </CategoryChip>
            ))}
          </div>
        ) : null}
      </section>

      {loading ? (
        <div
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          aria-busy="true"
          aria-label={t('common.loading')}
        >
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-border/70 p-4">
              <div className="flex items-center gap-3">
                <Skeleton className="size-14 rounded-2xl" />
                <div className="flex-1 space-y-2.5">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
              </div>
              <Skeleton className="mt-4 h-4 w-1/2" />
            </div>
          ))}
        </div>
      ) : error ? (
        <ErrorState onRetry={() => window.location.reload()} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={t('merchants.noResults')}
          hint={t('search.noResultsHint')}
          actionLabel={isFiltered ? t('filters.clear') : undefined}
          onAction={isFiltered ? () => { setSearch(''); setCategory(null) } : undefined}
        />
      ) : (
        <div className="space-y-6">
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visible.map((m) => (
              <MerchantCard
                key={m.id || m.slug || m.canonical_merchant || m.name}
                merchant={m}
                bankLogoByCode={bankLogoByCode}
              />
            ))}
          </ul>
          {visible.length < filtered.length ? (
            <div className="flex justify-center">
              <Button
                variant="outline"
                size="lg"
                className="rounded-full"
                onClick={() => setPaging({ filterKey, pages: pages + 1 })}
              >
                <Plus className="size-4" aria-hidden="true" />
                {t('merchants.showMore')}
                <span className="text-muted-foreground">
                  ({Math.min(PAGE_SIZE, filtered.length - visible.length)})
                </span>
              </Button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}

function CategoryChip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-sm font-semibold whitespace-nowrap transition-all duration-200',
        active
          ? 'border-primary-fill bg-primary-fill text-primary-fill-foreground shadow-[0_8px_20px_-12px_var(--primary-fill)]'
          : 'border-border/80 bg-card text-foreground/80 hover:border-primary/40 hover:bg-primary-soft hover:text-foreground dark:bg-secondary'
      )}
    >
      {children}
    </button>
  )
}

function MerchantAvatar({ merchant }: { merchant: Merchant }) {
  const src =
    (isUsableLogoUrl(merchant.logo_url) && merchant.logo_url) ||
    (isUsableLogoUrl(merchant.cover_image_url) && merchant.cover_image_url) ||
    null
  const [broken, setBroken] = useState(false)

  if (!src || broken) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          'bank-tone flex size-14 shrink-0 items-center justify-center rounded-2xl text-xl font-extrabold',
          `bank-tone-${bankTone(merchant.canonical_merchant || merchant.name)}`
        )}
      >
        {(merchant.name || '?').trim().charAt(0).toUpperCase()}
      </span>
    )
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      className="size-14 shrink-0 rounded-2xl border border-border/60 bg-muted object-cover"
      onError={() => setBroken(true)}
    />
  )
}

function BankMark({ code, logoUrl }: { code: string; logoUrl: string | null }) {
  const src = resolveBankLogoSrc(code, logoUrl)
  const [broken, setBroken] = useState(false)

  return (
    <span
      className={cn(
        'flex size-7 items-center justify-center overflow-hidden rounded-full border border-border/70 bg-card',
        `bank-tone-${bankTone(code)}`
      )}
    >
      {src && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="size-4 object-contain" onError={() => setBroken(true)} />
      ) : (
        <span className="text-[9px] font-bold">{(getBankInfo(code)?.short ?? code).slice(0, 3).toUpperCase()}</span>
      )}
    </span>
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
  const bankLabel = bankCodes.map((code) => getBankInfo(code)?.name ?? code).join(', ')

  return (
    <li className={`bank-tone-${bankTone(merchant.canonical_merchant || merchant.name)}`}>
      <Link
        href={`/merchants/${encodeURIComponent(slug)}`}
        className="bank-tint group flex h-full flex-col gap-3 rounded-2xl border border-border/80 bg-card p-4 shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-elevated"
      >
        <div className="flex items-start gap-3">
          <MerchantAvatar merchant={merchant} />
          <div className="min-w-0 flex-1 pt-0.5">
            <h2 className="font-display text-base leading-snug font-bold text-balance text-foreground">
              {merchant.name}
            </h2>
            {merchant.category ? (
              <p className="mt-1 text-xs text-muted-foreground">{merchant.category}</p>
            ) : null}
          </div>
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-border/60 pt-3">
          {merchant.offer_count != null ? (
            <span className="text-xs font-semibold text-foreground">
              {t('merchants.activeOffers', { count: merchant.offer_count })}
            </span>
          ) : bankCodes.length > 0 ? (
            <span className="text-xs font-semibold text-foreground">
              {t('merchants.acrossBanks', { count: bankCodes.length })}
            </span>
          ) : (
            <span />
          )}
          {bankCodes.length > 0 ? (
            <span
              role="img"
              aria-label={`${t('merchants.availableWith')} ${bankLabel}`}
              className="flex shrink-0 items-center"
            >
              <span className="flex -space-x-2">
                {bankCodes.slice(0, MAX_BANK_MARKS).map((code) => (
                  <BankMark key={code} code={code} logoUrl={bankLogoByCode.get(code.toLowerCase()) ?? null} />
                ))}
              </span>
              {bankCodes.length > MAX_BANK_MARKS ? (
                <span aria-hidden="true" className="ml-1.5 text-[11px] font-semibold text-muted-foreground">
                  +{bankCodes.length - MAX_BANK_MARKS}
                </span>
              ) : null}
            </span>
          ) : null}
        </div>
      </Link>
    </li>
  )
}
