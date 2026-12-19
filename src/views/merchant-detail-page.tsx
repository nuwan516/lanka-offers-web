'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { OfferCard } from '@/features/offers'
import { OfferGridSkeleton } from '@/components/shared/skeletons'
import { ErrorState } from '@/components/shared/error-state'
import { EmptyState } from '@/components/shared/empty-state'
import { SectionHeader } from '@/components/shared/section-header'
import { BankBadge } from '@/components/shared/bank-badge'
import { useI18n } from '@/i18n'
import { usePagedOffers } from '@/hooks/use-paged-offers'
import { useReferenceData } from '@/hooks/use-reference-data'
import { LoadMore } from '@/components/shared/load-more'
import { fetchMerchant } from '@/services/api/merchants'
import { bankTone, isUsableLogoUrl } from '@/lib/banks'
import { dedupeMerchantOffers } from '@/lib/merchant-offers'
import { cn } from '@/lib/utils'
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
    fetchMerchant(decoded)
      .then((data) => {
        if (!cancelled && data) {
          setMerchantInfo(data)
        }
      })
      .catch(() => {
        /* the offers below still render from the slug alone */
      })
    return () => {
      cancelled = true
    }
  }, [decoded])

  const displayName = merchantInfo?.name || decoded
  const avatarSrc =
    (isUsableLogoUrl(merchantInfo?.logo_url) && merchantInfo?.logo_url) ||
    (isUsableLogoUrl(merchantInfo?.cover_image_url) && merchantInfo?.cover_image_url) ||
    (isUsableLogoUrl(uniqueOffers[0]?.image_url) && uniqueOffers[0]?.image_url) ||
    null
  // The paged total is the API's count; the loaded cards are only a fallback.
  const offerTotal = total || uniqueOffers.length
  const aliases = merchantInfo?.aliases ?? []

  return (
    <div className="container-page space-y-6 py-6 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-500 lg:py-8">
      <div>
        <Button
          variant="ghost"
          size="sm"
          asChild
          className="-ml-3 rounded-full text-muted-foreground hover:text-foreground"
        >
          <Link href="/merchants">
            <ArrowLeft className="size-4" aria-hidden="true" />
            {t('nav.merchants')}
          </Link>
        </Button>
      </div>

      <header className="page-hero p-5 sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <MerchantHeroImage src={avatarSrc} name={displayName} />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {merchantInfo?.category ? (
                <Badge variant="secondary" className="px-2.5 py-1 text-xs font-semibold">
                  {merchantInfo.category}
                </Badge>
              ) : null}
              <Badge variant="outline" className="bg-card/80 px-2.5 py-1 text-xs font-semibold">
                {t('merchants.activeOffers', { count: offerTotal })}
              </Badge>
            </div>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">
              {displayName}
            </h1>
            {aliases.length > 0 ? (
              <p className="text-sm text-pretty text-muted-foreground">
                {t('merchants.alsoKnown', { names: aliases.slice(0, 3).join(', ') })}
              </p>
            ) : null}
          </div>
        </div>

        {merchantInfo?.banks && merchantInfo.banks.length > 0 ? (
          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border/60 pt-4">
            <span className="mr-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              {t('merchants.availableWith')}
            </span>
            {merchantInfo.banks.map((b) => (
              <span
                key={b}
                className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card px-2.5 py-1"
              >
                <BankBadge bankName={b} logoUrl={bankLogoByCode.get(b.toLowerCase())} />
              </span>
            ))}
          </div>
        ) : null}
      </header>

      <section aria-labelledby="merchant-offers-heading" className="space-y-5">
        <SectionHeader
          id="merchant-offers-heading"
          eyebrow={t('home.eyebrow')}
          title={t('merchants.offersFor', { merchant: displayName })}
        />

        {loading ? (
          <OfferGridSkeleton count={6} />
        ) : error ? (
          <ErrorState onRetry={refetch} />
        ) : uniqueOffers.length === 0 ? (
          <EmptyState
            title={t('search.noResults')}
            hint={t('search.noResultsHint')}
            actionLabel={t('merchants.browseAll')}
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
      </section>
    </div>
  )
}

function MerchantHeroImage({ src, name }: { src: string | null; name: string }) {
  const [broken, setBroken] = useState(false)

  if (!src || broken) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          'bank-tone flex size-20 shrink-0 items-center justify-center rounded-[1.75rem] text-3xl font-extrabold shadow-card sm:size-24 sm:text-4xl',
          `bank-tone-${bankTone(name)}`
        )}
      >
        {(name || '?').trim().charAt(0).toUpperCase()}
      </span>
    )
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      className="size-20 shrink-0 rounded-[1.75rem] border border-border/60 bg-muted object-cover shadow-card sm:size-24"
      onError={() => setBroken(true)}
    />
  )
}
