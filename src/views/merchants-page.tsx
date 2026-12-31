'use client'

import { useMemo, useState } from 'react'

import { MerchantShelf, MerchantTile } from '@/components/discovery/merchant-tile'
import { EmptyState } from '@/components/shared/empty-state'
import { ErrorState } from '@/components/shared/error-state'
import { PageHeader } from '@/components/shared/page-header'
import { SearchInput } from '@/components/shared/search-input'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useReferenceData } from '@/hooks/use-reference-data'
import { useI18n } from '@/i18n'
import { merchantGroup, type MerchantGroup } from '@/lib/merchant-groups'
import { cn } from '@/lib/utils'
import type { Merchant } from '@/types'

/** Rendered per page, so a directory with hundreds of merchants stays light. */
const PAGE_SIZE = 24
const GRID = 'grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 sm:gap-x-5 xl:grid-cols-4'

export function MerchantsPage() {
  const { t } = useI18n()
  const { merchants, loading, error } = useReferenceData()
  const [search, setSearch] = useState('')
  const [group, setGroup] = useState<MerchantGroup | null>(null)
  // Pages are keyed to the active filter, so a new search or group starts from page one.
  const [paging, setPaging] = useState({ filterKey: '', pages: 1 })

  const sorted = useMemo(
    () => [...merchants].sort((a, b) => (b.offer_count ?? 0) - (a.offer_count ?? 0) || a.name.localeCompare(b.name)),
    [merchants]
  )

  // Biggest groups first; the two that say least about the shop come last.
  const groups = useMemo(() => {
    const vague = (g: MerchantGroup) => ['lifestyle', 'other'].indexOf(g)
    const map = new Map<MerchantGroup, Merchant[]>()
    for (const m of sorted) {
      const key = merchantGroup(m.category)
      map.set(key, [...(map.get(key) ?? []), m])
    }
    return [...map].sort(
      ([a, x], [b, y]) => vague(a) - vague(b) || y.length - x.length
    )
  }, [sorted])

  const q = search.trim().toLowerCase()
  const filtered = useMemo(
    () =>
      sorted.filter(
        (m) =>
          (!group || merchantGroup(m.category) === group) &&
          (!q || [m.name, m.canonical_merchant, m.category, ...(m.aliases ?? [])].some((s) => s?.toLowerCase().includes(q)))
      ),
    [sorted, group, q]
  )

  const filterKey = `${q}\u0000${group ?? ''}`
  const pages = paging.filterKey === filterKey ? paging.pages : 1
  const visible = filtered.slice(0, pages * PAGE_SIZE)
  const browsing = !q && !group

  const choose = (next: MerchantGroup | null) => {
    setGroup(next)
    window.scrollTo({ top: 0 })
  }

  const options: Array<[MerchantGroup | null, string, number]> = [
    [null, t('merchants.all'), merchants.length],
    ...groups.map(([key, list]): [MerchantGroup, string, number] => [key, t(`merchants.group.${key}`), list.length]),
  ]

  return (
    <div className="container-page space-y-6 py-6 lg:py-8">
      <PageHeader
        title={t('merchants.title')}
        subtitle={
          <span aria-live="polite">
            {loading
              ? t('common.loading')
              : browsing
                ? t('merchants.subtitle', { count: merchants.length })
                : t('merchants.filtered', { count: filtered.length, total: merchants.length })}
          </span>
        }
        actions={
          <div role="search" className="w-full sm:w-80">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder={t('merchants.searchPlaceholder')}
              ariaLabel={t('merchants.searchPlaceholder')}
            />
          </div>
        }
      />

      {error ? (
        <ErrorState onRetry={() => window.location.reload()} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-10">
          <nav aria-label={t('filters.category')} className="min-w-0">
            <ul className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:sticky lg:top-24 lg:mx-0 lg:flex-col lg:gap-0.5 lg:px-0">
              {options.map(([key, label, count]) => (
                <li key={key ?? 'all'} className="shrink-0">
                  <button
                    type="button"
                    aria-pressed={group === key}
                    onClick={() => choose(key)}
                    className={cn(
                      'flex h-10 w-full cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 text-sm font-semibold whitespace-nowrap transition-colors lg:border-transparent',
                      group === key
                        ? 'border-primary-soft bg-primary-soft text-primary'
                        : 'border-border bg-card text-foreground/80 hover:bg-surface hover:text-foreground lg:bg-transparent'
                    )}
                  >
                    {label}
                    <span className="text-xs font-medium text-muted-foreground">{loading ? '' : count}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <div className="min-w-0">
            {loading ? (
              <div className={GRID} role="status" aria-label={t('common.loading')}>
                {Array.from({ length: 8 }, (_, i) => (
                  <div key={i} className="space-y-3">
                    <Skeleton className="aspect-[4/3] rounded-xl" />
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <EmptyState
                title={t('merchants.noResults')}
                hint={t('search.noResultsHint')}
                actionLabel={t('filters.clear')}
                onAction={() => {
                  setSearch('')
                  setGroup(null)
                }}
              />
            ) : browsing ? (
              <div className="space-y-10">
                <section className="space-y-4">
                  <h2 className="font-display text-xl font-bold tracking-tight">{t('merchants.popular')}</h2>
                  <MerchantShelf merchants={sorted.slice(0, 8)} />
                </section>
                {groups.map(([key, list]) => (
                  <section key={key} className="space-y-4 border-t border-border pt-6">
                    <div className="flex items-baseline justify-between gap-3">
                      <h2 className="font-display text-xl font-bold tracking-tight">{t(`merchants.group.${key}`)}</h2>
                      {list.length > 4 ? (
                        <button
                          type="button"
                          onClick={() => choose(key)}
                          className="shrink-0 cursor-pointer text-sm font-semibold text-primary underline-offset-4 hover:underline"
                        >
                          {t('merchants.seeAll', { count: list.length })}
                        </button>
                      ) : null}
                    </div>
                    <MerchantShelf merchants={list.slice(0, 4)} />
                  </section>
                ))}
              </div>
            ) : (
              <div className="space-y-8">
                <ul className={GRID}>
                  {visible.map((m) => (
                    <li key={m.id || m.slug || m.name}>
                      <MerchantTile merchant={m} />
                    </li>
                  ))}
                </ul>
                {visible.length < filtered.length ? (
                  <div className="flex justify-center">
                    <Button variant="outline" size="lg" onClick={() => setPaging({ filterKey, pages: pages + 1 })}>
                      {t('merchants.showMore')}
                    </Button>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
