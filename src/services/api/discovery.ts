import { apiFetch } from './client'
import type { DiscoveryFeedQuery, DiscoveryFeedResponse } from '@/types/discovery'

/**
 * Mixed discovery feed seam. Stage 1 returns bank-offer projections only.
 * Prefer `/api/offers` for bank-only browse, filters, and nearby.
 */
export async function fetchDiscoveryFeed(
  query: DiscoveryFeedQuery = {},
  signal?: AbortSignal
): Promise<DiscoveryFeedResponse> {
  return apiFetch<DiscoveryFeedResponse>('/api/discovery', {
    params: { ...query },
    signal,
  })
}
