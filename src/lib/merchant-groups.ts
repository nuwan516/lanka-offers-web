/**
 * Banks name the same kind of shop in dozens of ways ("Hotel", "Hotels & Villas", "Leisure").
 * The directory shows these groups instead; the first matching rule wins.
 */
const RULES = [
  ['solar', /solar/],
  ['travel', /travel/],
  ['food', /dining|restaurant|food|pub/],
  ['stay', /hotel|villa|leisure|resort/],
  ['health', /health|hospital|wellness|salon|\bspa\b|beauty/],
  ['online', /online/],
  ['fashion', /cloth|fashion|jewel|watch/],
  ['home', /electronic|home|appliance/],
  ['auto', /auto/],
  ['grocery', /supermarket|grocer/],
  ['education', /education/],
  ['lifestyle', /lifestyle|shopping/],
] as const

export type MerchantGroup = (typeof RULES)[number][0] | 'other'

/** Names that describe the card or campaign ("Visa Offers", "All") say nothing about the shop: "other". */
export function merchantGroup(category?: string | null): MerchantGroup {
  const name = (category ?? '').toLowerCase()
  return RULES.find(([, rule]) => rule.test(name))?.[0] ?? 'other'
}
