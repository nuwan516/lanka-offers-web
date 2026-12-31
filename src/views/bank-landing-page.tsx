'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMemo } from 'react'

import { OfferCard } from '@/features/offers'
import { OfferGridSkeleton } from '@/components/shared/skeletons'
import { ErrorState } from '@/components/shared/error-state'
import { EmptyState } from '@/components/shared/empty-state'
import { LoadMore } from '@/components/shared/load-more'
import { Button } from '@/components/ui/button'
import { useI18n } from '@/i18n'
import { PAGE_SIZE, usePagedOffers } from '@/hooks/use-paged-offers'
import { getBankInfo, getBankName, resolveBankLogoSrc } from '@/lib/banks'
import { isExpired } from '@/lib/offers'

interface BankLandingPageProps {
  code: string
}

export function BankLandingPage({ code }: BankLandingPageProps) {
  const { t } = useI18n()
  const router = useRouter()
  const bankCode = code.trim().toLowerCase()
  const info = getBankInfo(bankCode)
  const name = getBankName(bankCode) || bankCode

  const paged = usePagedOffers({ bank: bankCode }, { pageSize: PAGE_SIZE })
  const logo = resolveBankLogoSrc(bankCode, null)
  const live = useMemo(() => paged.offers.filter((o) => !isExpired(o.valid_to)), [paged.offers])

  return (
    <div className="container-page space-y-6 py-6 lg:py-8">
      <nav aria-label={t('nav.breadcrumb')} className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          {t('nav.home')}
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/explore" className="hover:text-foreground">
          {t('nav.explore')}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-foreground">{info?.short || name}</span>
      </nav>

      <header className="flex flex-col gap-5 border-b border-border pb-6 sm:flex-row sm:items-center">
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logo}
            alt=""
            className="size-20 shrink-0 rounded-xl border border-border bg-white object-contain p-3 shadow-card sm:size-24"
          />
        ) : null}
        <div className="min-w-0 flex-1 space-y-1">
          <h1 className="font-display text-3xl font-bold tracking-tight text-balance sm:text-4xl">{name}</h1>
          <p className="text-muted-foreground">{t('landing.bankSubtitle', { bank: name })}</p>
          {paged.total > 0 ? <p className="font-semibold">{t('landing.count', { count: paged.total })}</p> : null}
        </div>
        <Button variant="outline" asChild className="self-start sm:self-center">
          <Link href={`/explore?bank=${encodeURIComponent(bankCode)}`}>{t('landing.openExplore')}</Link>
        </Button>
      </header>

      {paged.loading ? (
        <OfferGridSkeleton />
      ) : paged.error ? (
        <ErrorState onRetry={paged.refetch} />
      ) : live.length === 0 ? (
        <EmptyState
          title={t('landing.emptyBank')}
          hint={t('landing.emptyHint')}
          actionLabel={t('nav.explore')}
          onAction={() => router.push('/explore')}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {live.map((offer) => (
              <OfferCard key={offer.id} offer={offer} />
            ))}
          </div>
          <LoadMore
            shown={live.length}
            total={paged.total}
            hasMore={paged.hasMore}
            loading={paged.loadingMore}
            error={Boolean(paged.moreError)}
            onLoadMore={paged.loadMore}
          />
        </>
      )}
    </div>
  )
}
