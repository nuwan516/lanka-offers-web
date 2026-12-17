'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { ArrowLeft, Store } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { OfferCard } from '@/features/offers'
import { OfferGridSkeleton } from '@/components/shared/skeletons'
import { ErrorState } from '@/components/shared/error-state'
import { EmptyState } from '@/components/shared/empty-state'
import { BankBadge } from '@/components/shared/bank-badge'
import { useI18n } from '@/i18n'
import { usePagedOffers } from '@/hooks/use-paged-offers'
import { useReferenceData } from '@/hooks/use-reference-data'
import { LoadMore } from '@/components/shared/load-more'
import { fetchMerchant } from '@/services/api/merchants'
import { isUsableLogoUrl } from '@/lib/banks'
import { dedupeMerchantOffers } from '@/lib/merchant-offers'
import type { Merchant } from '@/types'

export function MerchantDetailPage({ params }: { params?: { merchant?: string } }) {
  const routerParams = useParams<{ merchant?: string }>()
  const merchantSlug = params?.merchant ?? routerParams?.merchant
  const { t } = useI18n()
  const decoded = decodeURIComponent(merchantSlug || '')

  const [merchantInfo, setMerchantInfo] = useState<Merchant | null>(null)
  const { banks } = useReferenceData()

  const bankLogoByCode = useMemo(() => {
    const map = new Map<string, string | null>()
    for (const b of banks) {
      const code = (b.code || '').toLowerCase()
      if (!code) continue
      map.set(code, b.logo_url ?? b.logoUrl ?? null)
    }
    return map
  }, [banks])

  const { offers, loading, error, refetch, total, hasMore, loadingMore, moreError, loadMore } =
    usePagedOffers({
      merchant: decoded,
    })

  const uniqueOffers = useMemo(() => dedupeMerchantOffers(offers), [offers])

  useEffect(() => {
    if (!decoded) return
    let cancelled = false
    fetchMerchant(decoded).then((data) => {
      if (!cancelled && data) {
        setMerchantInfo(data)
      }
    })
    return () => {
      cancelled = true
    }
  }, [decoded])

  const avatarSrc =
    (isUsableLogoUrl(merchantInfo?.logo_url) && merchantInfo?.logo_url) ||
    (isUsableLogoUrl(merchantInfo?.cover_image_url) && merchantInfo?.cover_image_url) ||
    (isUsableLogoUrl(uniqueOffers[0]?.image_url) && uniqueOffers[0]?.image_url) ||
    null

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      <Button variant="ghost" size="sm" asChild className="mb-4">
        <Link href="/merchants">
          <ArrowLeft className="size-4" />
          {t('nav.merchants')}
        </Link>
      </Button>

      <div className="mb-8 rounded-xl border bg-card p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <MerchantHeroImage src={avatarSrc} />
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {merchantInfo?.name || decoded}
              </h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                {merchantInfo?.category && (
                  <Badge variant="secondary" className="text-xs">
                    {merchantInfo.category}
                  </Badge>
                )}
                {merchantInfo?.aliases && merchantInfo.aliases.length > 0 && (
                  <span className="text-xs text-muted-foreground">
                    Also known as: {merchantInfo.aliases.slice(0, 2).join(', ')}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="bg-muted/40 px-3 py-1 text-xs font-medium">
              {loading ? '…' : uniqueOffers.length || total}{' '}
              {(uniqueOffers.length || total) === 1 ? 'Active Offer' : 'Active Offers'}
            </Badge>
          </div>
        </div>

        {merchantInfo?.banks && merchantInfo.banks.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-4">
            <span className="text-xs font-medium text-muted-foreground">Available with cards from:</span>
            {merchantInfo.banks.map((b) => (
              <BankBadge
                key={b}
                bankName={b}
                logoUrl={bankLogoByCode.get(b.toLowerCase())}
              />
            ))}
          </div>
        )}
      </div>

      <h2 className="mb-4 text-lg font-semibold tracking-tight text-foreground">
        {t('merchants.offersFor', { merchant: merchantInfo?.name || decoded })}
      </h2>

      {loading ? (
        <OfferGridSkeleton count={6} />
      ) : error ? (
        <ErrorState onRetry={refetch} />
      ) : uniqueOffers.length === 0 ? (
        <EmptyState
          title={t('search.noResults')}
          hint={t('search.noResultsHint')}
          actionLabel="Browse all merchants"
          onAction={() => (window.location.href = '/merchants')}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {uniqueOffers.map((offer) => (
              <OfferCard key={offer.id} offer={offer} />
            ))}
          </div>
          <LoadMore
            shown={uniqueOffers.length}
            total={total}
            hasMore={hasMore}
            loading={loadingMore}
            error={!!moreError}
            onLoadMore={loadMore}
          />
        </>
      )}
    </div>
  )
}

function MerchantHeroImage({ src }: { src: string | null }) {
  const [broken, setBroken] = useState(false)

  if (!src || broken) {
    return (
      <div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Store className="size-7" />
      </div>
    )
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      className="size-14 shrink-0 rounded-xl object-cover bg-muted"
      onError={() => setBroken(true)}
    />
  )
}
