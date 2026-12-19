'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMemo } from 'react'

import { OfferCard } from '@/features/offers'
import { OfferGridSkeleton } from '@/components/shared/skeletons'
import { ErrorState } from '@/components/shared/error-state'
import { EmptyState } from '@/components/shared/empty-state'
import { LoadMore } from '@/components/shared/load-more'
import { PageHeader } from '@/components/shared/page-header'
import { Button } from '@/components/ui/button'
import { useI18n } from '@/i18n'
import { useCategories } from '@/hooks/use-categories'
import { PAGE_SIZE, usePagedOffers } from '@/hooks/use-paged-offers'
import { categoryFromSlug } from '@/lib/slugs'
import { isExpired } from '@/lib/offers'

interface CategoryLandingPageProps {
  slug: string
}

export function CategoryLandingPage({ slug }: CategoryLandingPageProps) {
  const { t } = useI18n()
  const router = useRouter()
  const catalog = useCategories()
  const category = useMemo(
    () => categoryFromSlug(slug, catalog) || slug.replace(/-/g, ' '),
    [slug, catalog]
  )

  const paged = usePagedOffers({ category }, { pageSize: PAGE_SIZE, enabled: Boolean(category) })
  const live = useMemo(() => paged.offers.filter((o) => !isExpired(o.valid_to)), [paged.offers])

  return (
    <div className="container-page space-y-6 py-6 lg:py-8">
      <PageHeader
        title={category}
        subtitle={
          <>
            <nav
              aria-label={t('nav.breadcrumb')}
              className="mb-1.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
            >
              <Link href="/" className="hover:text-foreground">
                {t('nav.home')}
              </Link>
              <span aria-hidden="true">/</span>
              <Link href="/explore" className="hover:text-foreground">
                {t('nav.explore')}
              </Link>
              <span aria-hidden="true">/</span>
              <span className="font-medium text-foreground">{category}</span>
            </nav>
            <p>{t('landing.categorySubtitle', { category })}</p>
          </>
        }
        actions={
          <Button variant="outline" asChild>
            <Link href={`/explore?category=${encodeURIComponent(category)}`}>{t('landing.openExplore')}</Link>
          </Button>
        }
      />

      {paged.loading ? (
        <OfferGridSkeleton />
      ) : paged.error ? (
        <ErrorState onRetry={paged.refetch} />
      ) : live.length === 0 ? (
        <EmptyState
          title={t('landing.emptyCategory')}
          hint={t('landing.emptyHint')}
          actionLabel={t('nav.explore')}
          onAction={() => router.push('/explore')}
        />
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {t('landing.count', { count: paged.total })}
          </p>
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
