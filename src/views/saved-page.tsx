'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

import { OfferCard } from '@/features/offers'
import { OfferGridSkeleton } from '@/components/shared/skeletons'
import { ErrorState } from '@/components/shared/error-state'
import { EmptyState } from '@/components/shared/empty-state'
import { useI18n } from '@/i18n'
import { useSavedOffers } from '@/hooks/use-saved-offers'
import { fetchOffersByIds } from '@/services/api/offers'
import { isExpired } from '@/lib/offers'
import type { Offer } from '@/types'

export function SavedPage() {
  const { t } = useI18n()
  const router = useRouter()
  const { savedIds } = useSavedOffers()
  const [savedOffers, setSavedOffers] = useState<Offer[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const [nonce, setNonce] = useState(0)
  const refetch = () => setNonce((n) => n + 1)
  const idsKey = savedIds.join(',')

  // Fetch only the saved offers by id; the whole catalogue is not loaded to find them.
  useEffect(() => {
    const ids = idsKey ? idsKey.split(',') : []
    if (ids.length === 0) {
      setSavedOffers([])
      setLoading(false)
      return
    }
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    fetchOffersByIds(ids, controller.signal)
      .then((offers) => {
        setSavedOffers(offers.filter((o) => !isExpired(o.valid_to)))
        setLoading(false)
      })
      .catch((err: Error) => {
        if (controller.signal.aborted) return
        setError(err)
        setLoading(false)
      })
    return () => controller.abort()
  }, [idsKey, nonce])

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 motion-safe:animate-in motion-safe:fade-in sm:px-6 lg:px-8 lg:py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t('saved.title')}</h1>
          <p className="text-sm text-muted-foreground">
            {loading
              ? t('common.loading')
              : savedOffers.length > 0
                ? t('saved.onDevice', { count: savedOffers.length })
                : t('saved.localNote')}
          </p>
        </div>
        <Link
          href="/preferences"
          className="text-sm font-semibold text-primary hover:underline"
        >
          {t('nav.preferences')}
        </Link>
      </div>
      {loading ? (
        <OfferGridSkeleton />
      ) : error ? (
        <ErrorState onRetry={refetch} />
      ) : savedOffers.length === 0 ? (
        <EmptyState
          title={t('saved.empty')}
          hint={t('saved.emptyHint')}
          actionLabel={t('saved.explore')}
          onAction={() => router.push('/explore')}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {savedOffers.map((offer) => (
            <OfferCard key={offer.id} offer={offer} />
          ))}
        </div>
      )}
    </div>
  )
}
