import type { Offer } from '@/types'
import { hasConfirmedBranch } from './offers.ts'

/** Upper edges in km; the last group is everything further away. */
const EDGES = [1, 5, 10, Infinity]

export interface DistanceGroup {
  /** Range in km, or null when the offer has no confirmed branch to measure to. */
  range: { from: number; to: number } | null
  offers: Offer[]
}

/** Splits offers (already sorted nearest first) into distance ranges, without the empty ones. */
export function groupByDistance(offers: Offer[]): DistanceGroup[] {
  const measured = (o: Offer) => hasConfirmedBranch(o) && o.distance_km != null
  return [
    ...EDGES.map((to, i) => {
      const from = EDGES[i - 1] ?? 0
      return {
        range: { from, to },
        offers: offers.filter((o) => measured(o) && o.distance_km! < to && o.distance_km! >= from),
      }
    }),
    { range: null, offers: offers.filter((o) => !measured(o)) },
  ].filter((g) => g.offers.length > 0)
}
