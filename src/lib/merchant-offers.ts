import type { Offer } from '@/types'

/**
 * Drop exact id/unique_id repeats and near-duplicate scrape rows
 * (same bank + same title + same discount) that show up on merchant pages.
 */
export function dedupeMerchantOffers(offers: Offer[]): Offer[] {
  const seenIds = new Set<string>()
  const seenSoft = new Set<string>()
  const out: Offer[] = []

  for (const offer of offers) {
    const idKey = offer.unique_id || offer.id
    if (idKey && seenIds.has(idKey)) continue

    const soft = [
      (offer.bank || '').trim().toLowerCase(),
      (offer.title || '').trim().toLowerCase(),
      String(offer.discount_percentage ?? ''),
    ].join('|')

    if (soft !== '||' && seenSoft.has(soft)) continue

    if (idKey) seenIds.add(idKey)
    if (soft !== '||') seenSoft.add(soft)
    out.push(offer)
  }

  return out
}
