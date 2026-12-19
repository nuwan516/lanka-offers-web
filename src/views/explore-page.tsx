'use client'

import { useSearchParams, useRouter, usePathname } from 'next/navigation'
import { SlidersHorizontal, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { OfferCard } from '@/features/offers'
import { OfferGridSkeleton } from '@/components/shared/skeletons'
import { ErrorState } from '@/components/shared/error-state'
import { EmptyState } from '@/components/shared/empty-state'
import { LoadMore } from '@/components/shared/load-more'
import { SearchInput } from '@/components/shared/search-input'
import { PageHeader } from '@/components/shared/page-header'
import { BankFilterChips, useBankOptions } from '@/components/shared/bank-filter-chips'
import { useI18n } from '@/i18n'
import { useCategories } from '@/hooks/use-categories'
import { useOffers } from '@/hooks/use-offers'
import { PAGE_SIZE, usePagedOffers } from '@/hooks/use-paged-offers'
import { getBankName } from '@/lib/banks'
import { filterOffers, isExpired, sortOffers } from '@/lib/offers'
import { cn } from '@/lib/utils'

const SORTS = ['newest', 'discount', 'endingSoon'] as const
const CARD_TYPES = ['Credit Card', 'Debit Card']
const ALL = 'all'

export function ExplorePage() {
  const { t } = useI18n()
  const router = useRouter()
  const pathname = usePathname() || '/explore'
  const searchParams = useSearchParams()
  const [sheetOpen, setSheetOpen] = useState(false)
  const [visible, setVisible] = useState(PAGE_SIZE)
  const [searchPending, setSearchPending] = useState(false)
  const banks = useBankOptions()

  const bank = searchParams?.get('bank') || ''
  const search = searchParams?.get('search') || ''
  const category = searchParams?.get('category') || ''
  const cardType = searchParams?.get('cardType') || ''
  const activeFrom = searchParams?.get('activeFrom') || ''
  const activeTo = searchParams?.get('activeTo') || ''
  const sortParam = searchParams?.get('sortBy') || 'newest'
  const sortBy = (SORTS as readonly string[]).includes(sortParam) ? sortParam : 'newest'

  // The API filters by bank, category and search and returns newest first, one page at a time.
  // Sorting by discount or end date, and filtering by card type, need every offer, so those
  // switch to loading the full set and working on it here.
  const needsAll = sortBy !== 'newest' || cardType !== ''
  const query = {
    bank: bank || undefined,
    category: category || undefined,
    search: search || undefined,
    activeFrom: activeFrom || undefined,
    activeTo: activeTo || undefined,
  }
  const paged = usePagedOffers(query, { enabled: !needsAll })
  const all = useOffers(query, needsAll)
  const categories = useCategories()

  useEffect(
    () => setVisible(PAGE_SIZE),
    [bank, search, category, cardType, activeFrom, activeTo, sortBy]
  )

  const allMatches = useMemo(
    () =>
      sortOffers(
        filterOffers(
          all.offers.filter((o) => !isExpired(o.valid_to)),
          { cardType }
        ),
        sortBy
      ),
    [all.offers, cardType, sortBy]
  )
  const pagedLive = useMemo(() => paged.offers.filter((o) => !isExpired(o.valid_to)), [paged.offers])

  const loading = needsAll ? all.loading : paged.loading
  const error = needsAll ? all.error : paged.error
  const refetch = needsAll ? all.refetch : paged.refetch
  const list = needsAll ? allMatches.slice(0, visible) : pagedLive
  const matchCount = needsAll ? allMatches.length : paged.total
  const refreshing = (loading || searchPending) && list.length > 0 && !error
  const busy = loading || searchPending

  const updateParams = (patch: Record<string, string>) => {
    const next = new URLSearchParams(searchParams ? searchParams.toString() : '')
    for (const [key, value] of Object.entries(patch)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    const qs = next.toString()
    router.push(qs ? `${pathname}?${qs}` : pathname)
  }

  const updateParam = (key: string, value: string) => updateParams({ [key]: value })

  const clearFilters = () => router.push(pathname)

  const dateChipLabel =
    activeFrom || activeTo
      ? [activeFrom || '…', activeTo || '…'].join(' → ')
      : ''

  const chips = [
    bank && { key: 'bank', label: getBankName(bank) },
    category && { key: 'category', label: category },
    cardType && { key: 'cardType', label: cardType },
    dateChipLabel && {
      key: 'dateRange',
      label: dateChipLabel,
      clear: () => updateParams({ activeFrom: '', activeTo: '' }),
    },
    search && { key: 'search', label: `“${search}”` },
  ].filter(Boolean) as { key: string; label: string; clear?: () => void }[]

  const filterFields = (withBank: boolean) => (
    <div className="space-y-5">
      {withBank && (
        <FilterSelect
          label={t('filters.bank')}
          allLabel={t('filters.allBanks')}
          value={bank}
          onChange={(v) => updateParam('bank', v)}
          options={banks.map((b) => ({ value: b.code, label: b.name }))}
        />
      )}
      <FilterSelect
        label={t('filters.category')}
        allLabel={t('filters.allCategories')}
        value={category}
        onChange={(v) => updateParam('category', v)}
        options={categories.map((c) => ({ value: c, label: c }))}
      />
      <FilterSelect
        label={t('filters.cardType')}
        allLabel={t('filters.allCardTypes')}
        value={cardType}
        onChange={(v) => updateParam('cardType', v)}
        options={CARD_TYPES.map((c) => ({ value: c, label: c }))}
      />
      <div className="space-y-1.5">
        <span className="text-sm font-semibold">{t('filters.dateRange')}</span>
        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1 text-xs text-muted-foreground">
            <span>{t('filters.dateFrom')}</span>
            <input
              type="date"
              value={activeFrom}
              max={activeTo || undefined}
              onChange={(e) => updateParam('activeFrom', e.target.value)}
              className="h-10 w-full rounded-xl border border-input/80 bg-card px-3 text-sm text-foreground outline-none transition-[box-shadow,border-color] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/25 dark:bg-popover"
              aria-label={t('filters.dateFrom')}
            />
          </label>
          <label className="space-y-1 text-xs text-muted-foreground">
            <span>{t('filters.dateTo')}</span>
            <input
              type="date"
              value={activeTo}
              min={activeFrom || undefined}
              onChange={(e) => updateParam('activeTo', e.target.value)}
              className="h-10 w-full rounded-xl border border-input/80 bg-card px-3 text-sm text-foreground outline-none transition-[box-shadow,border-color] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/25 dark:bg-popover"
              aria-label={t('filters.dateTo')}
            />
          </label>
        </div>
      </div>
    </div>
  )

  return (
    <div className="container-page space-y-6 py-6 lg:py-8">
      <PageHeader
        eyebrow={t('home.eyebrow')}
        title={t('nav.explore')}
        subtitle={
          <span aria-live="polite">{loading ? t('common.loading') : t('search.results', { count: matchCount })}</span>
        }
        actions={
          <>
            <Button
              variant="outline"
              className="gap-2 rounded-full lg:hidden"
              onClick={() => setSheetOpen(true)}
              aria-expanded={sheetOpen}
              aria-haspopup="dialog"
              aria-label={t('filters.title')}
            >
              <SlidersHorizontal className="size-4" aria-hidden="true" />
              <span aria-hidden="true">{t('filters.title')}</span>
              {chips.length > 0 && (
                <span
                  aria-hidden="true"
                  className="inline-flex size-5 items-center justify-center rounded-full bg-primary-fill text-[11px] font-bold text-primary-fill-foreground"
                >
                  {chips.length}
                </span>
              )}
            </Button>
            <Select value={sortBy} onValueChange={(v) => updateParam('sortBy', v === 'newest' ? '' : v)}>
              <SelectTrigger className="w-44 bg-card" aria-label={t('filters.sortBy')}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SORTS.map((s) => (
                  <SelectItem key={s} value={s}>
                    {t(`sort.${s}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        }
      />

      <div className="surface-panel space-y-4 p-3 sm:p-4">
        <div className="max-w-2xl" role="search">
          <SearchInput value={search} onChange={(v) => updateParam('search', v)} onPendingChange={setSearchPending} />
        </div>
        {/* Bank chips sit here on desktop, beside the sidebar. On smaller screens the sheet holds them. */}
        <div className="hidden space-y-2 lg:block">
          <p className="text-sm font-semibold text-foreground">{t('filters.bank')}</p>
          <BankFilterChips value={bank} onChange={(v) => updateParam('bank', v)} className="mx-0 px-0" />
        </div>
      </div>

      {chips.length > 0 && (
        <ul className="flex flex-wrap items-center gap-2" aria-label={t('filters.active')}>
          {chips.map((c) => (
            <li key={c.key} className="motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95">
              <button
                type="button"
                onClick={() => (c.clear ? c.clear() : updateParam(c.key, ''))}
                aria-label={t('filters.remove', { label: c.label })}
                className="inline-flex h-8 max-w-full items-center gap-1.5 rounded-full border border-primary/25 bg-primary-soft px-3 text-sm font-semibold text-primary transition-colors hover:border-primary/50"
              >
                <span className="truncate">{c.label}</span>
                <X className="size-3.5 shrink-0" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <div className="surface-panel sticky top-24 p-5">
            <div className="mb-5 flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold">{t('filters.title')}</h2>
              {chips.length > 0 ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  {t('filters.clear')}
                </button>
              ) : null}
            </div>
            {filterFields(false)}
          </div>
        </aside>

        <div aria-busy={busy} className={cn('min-w-0', refreshing && 'opacity-70 transition-opacity')}>
          {loading && list.length === 0 ? (
            <OfferGridSkeleton count={9} className="xl:grid-cols-3" />
          ) : error ? (
            <ErrorState onRetry={refetch} />
          ) : list.length === 0 ? (
            <EmptyState
              title={t('search.noResults')}
              hint={t('search.noResultsHint')}
              actionLabel={chips.length > 0 ? t('filters.clear') : undefined}
              onAction={clearFilters}
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {list.map((offer) => (
                  <OfferCard key={offer.id} offer={offer} />
                ))}
              </div>
              {!refreshing &&
                (needsAll ? (
                  <LoadMore
                    shown={list.length}
                    total={allMatches.length}
                    hasMore={visible < allMatches.length}
                    onLoadMore={() => setVisible((v) => v + PAGE_SIZE)}
                  />
                ) : (
                  <LoadMore
                    shown={paged.offers.length}
                    total={paged.total}
                    hasMore={paged.hasMore}
                    loading={paged.loadingMore}
                    error={!!paged.moreError}
                    onLoadMore={paged.loadMore}
                  />
                ))}
            </>
          )}
        </div>
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="bottom" className="mx-auto max-h-[85vh] overflow-y-auto rounded-t-[1.75rem]">
          <SheetHeader className="border-b border-border/60 pr-12">
            <SheetTitle className="font-display text-xl">{t('filters.title')}</SheetTitle>
            <SheetDescription>{t('filters.sheetHint')}</SheetDescription>
          </SheetHeader>
          <div className="space-y-5 px-4 pt-2 pb-2">{filterFields(true)}</div>
          <div className="sticky bottom-0 border-t border-border/60 bg-card p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <SheetClose asChild>
              <Button className="w-full" variant="accent">
                {t('filters.showResults')}
              </Button>
            </SheetClose>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}

interface FilterSelectProps {
  label: string
  allLabel: string
  value: string
  onChange: (value: string) => void
  options: { value: string; label: string }[]
}

function FilterSelect({ label, allLabel, value, onChange, options }: FilterSelectProps) {
  return (
    <div className="space-y-1.5">
      <span className="text-sm font-semibold">{label}</span>
      <Select value={value || ALL} onValueChange={(v) => onChange(v === ALL ? '' : v)}>
        <SelectTrigger className="w-full bg-card" aria-label={label}>
          <SelectValue placeholder={allLabel} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{allLabel}</SelectItem>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
