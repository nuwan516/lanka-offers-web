import type { Offer } from '@/types'

function normalizeKeyPart(value: string | null | undefined): string {
  return (value ?? '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}%]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Drop exact id/unique_id repeats and near-duplicate scrape rows
 * (same bank + normalized title + discount + card type + validity)
 * that show up on merchant pages.
 */
export function dedupeMerchantOffers(offers: Offer[]): Offer[] {
  const seenIds = new Set<string>()
  const seenSoft = new Set<string>()
  const out: Offer[] = []

  for (const offer of offers) {
    const idKey = offer.unique_id || offer.id
    if (idKey && seenIds.has(idKey)) continue

    const bank = normalizeKeyPart(offer.bank)
    const title = normalizeKeyPart(offer.title)
    const disc = String(offer.discount_percentage ?? '').trim()
    const card = normalizeKeyPart(offer.card_type)
    const validTo = (offer.valid_to ?? '').slice(0, 10)

    const soft = [bank, title, disc, card, validTo].join('|')
    const loose = [bank, title, disc].join('|')

    if ((title && seenSoft.has(soft)) || (title && disc && seenSoft.has(loose))) continue

    if (idKey) seenIds.add(idKey)
    if (title) {
      seenSoft.add(soft)
      if (disc) seenSoft.add(loose)
    }
    out.push(offer)
  }

  return out
}
