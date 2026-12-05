'use client'

import { useEffect, useState } from 'react'

import { fetchDiscoveryFeed } from '@/services/api/discovery'
import type { DiscoveryFeedQuery, DiscoveryItem } from '@/types/discovery'

/**
 * Placeholder consumer for the future mixed discovery feed.
 * Home/explore continue to use `/api/offers` until Events/Places ship.
 */
export function useDiscoveryFeed(query: DiscoveryFeedQuery = {}) {
  const [items, setItems] = useState<DiscoveryItem[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const typeKey = query.type ?? ''
  const limitKey = query.limit ?? ''
  const offsetKey = query.offset ?? ''

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    fetchDiscoveryFeed(
      {
        type: query.type,
        limit: query.limit,
        offset: query.offset,
      },
      controller.signal
    )
      .then((res) => {
        setItems(res.items ?? [])
        setTotal(res.total ?? 0)
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return
        setError(err instanceof Error ? err : new Error('Failed to load discovery'))
        setItems([])
        setTotal(0)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
    // Primitive keys keep the effect stable without serializing the query object.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional key deps
  }, [typeKey, limitKey, offsetKey])

  return { items, total, loading, error }
}
