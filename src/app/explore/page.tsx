import { Suspense } from 'react'
import { ExplorePage } from '@/views/explore-page'
import { OfferGridSkeleton } from '@/components/shared/skeletons'

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
          <OfferGridSkeleton count={9} />
        </div>
      }
    >
      <ExplorePage />
    </Suspense>
  )
}
