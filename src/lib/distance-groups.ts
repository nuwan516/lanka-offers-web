import type { Offer } from '@/types'
import { getConfirmedBranches, getMerchantName, hasConfirmedBranch, haversineDistance } from './offers.ts'
import { merchantGroup } from './merchant-groups.ts'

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

/** Confirmed branches nearest first; area-only offers last (their distance is to a town centre). */
export function sortNearest(offers: Offer[]): Offer[] {
  const rank = (o: Offer) => (hasConfirmedBranch(o) ? (o.distance_km ?? Number.MAX_VALUE / 2) : Number.MAX_VALUE)
  return [...offers].sort((a, b) => rank(a) - rank(b))
}

/** The confirmed branch of this offer closest to a point, or null when it has none. */
export function nearestBranch(offer: Offer, at: { lat: number; lng: number }) {
  if (!hasConfirmedBranch(offer)) return null
  const km = (b: { lat: number; lng: number }) => haversineDistance(at.lat, at.lng, b.lat, b.lng)
  return getConfirmedBranches(offer).reduce<ReturnType<typeof getConfirmedBranches>[number] | null>(
    (best, b) => (best && km(best) <= km(b) ? best : b),
    null
  )
}

/** The nearest offers for a short list: one per address, so a hotel with five bank offers does not fill it. */
export function nearestPlaces(offers: Offer[], at: { lat: number; lng: number }, count: number): Offer[] {
  const seen = new Set<string>()
  return sortNearest(offers)
    .filter((o) => {
      const b = nearestBranch(o, at)
      const key = b && `${b.lat.toFixed(3)},${b.lng.toFixed(3)}`
      if (!key || seen.has(key)) return false
      seen.add(key)
      return true
    })
    .slice(0, count)
}

export interface NearbyFilter {
  bank?: string
  /** A merchantGroup key. */
  group?: string
  search?: string
}

export function matchesNearby(offer: Offer, { bank, group, search }: NearbyFilter): boolean {
  if (bank && offer.bank?.toLowerCase() !== bank) return false
  if (group && merchantGroup(offer.category) !== group) return false
  const text = [getMerchantName(offer), offer.canonical_merchant, offer.title, offer.matched_branch_name, offer.matched_branch_address]
    .join(' ')
    .toLowerCase()
  return (search ?? '').toLowerCase().split(/\s+/).every((word) => text.includes(word))
}
