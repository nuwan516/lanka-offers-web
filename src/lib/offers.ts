import type { Offer, LocationScope, CardEligibility, CardPreference, InstallmentPlan } from '@/types'

const COLOMBO_TZ = 'Asia/Colombo'

/** Numeric discount from the API's string field, or null when absent/invalid. */
export function parseDiscount(value?: number | string | null): number | null {
  if (value === undefined || value === null || value === '') return null
  const num = typeof value === 'string' ? parseFloat(value) : value
  return Number.isFinite(num) && num > 0 ? num : null
}

export function formatDiscount(value?: number | string | null): string | null {
  const num = parseDiscount(value)
  // Kept to the bank's own figure: rounding 7.5% to 8% would overstate the offer.
  return num === null ? null : `${Number(num.toFixed(2))}%`
}

const UP_TO_PERCENT = /\bup\s*to\s+(?:rs\.?\s*)?(\d+(?:\.\d+)?)\s*%/gi

export interface DiscountPresentation {
  value: string
  /** true only when the bank's own title/description says "up to". */
  isUpTo: boolean
}

/**
 * Prefer API `discount_qualifier` when present; otherwise infer from bank wording.
 * Never invent "up to" without evidence.
 */
export function getDiscountPresentation(offer: Offer): DiscountPresentation | null {
  const value = formatDiscount(offer.discount_percentage)
  if (!value) return null
  if (offer.discount_qualifier === 'UP_TO') return { value, isUpTo: true }
  if (offer.discount_qualifier === 'EXACT') return { value, isUpTo: false }

  const text = `${offer.title ?? ''} ${offer.description ?? ''}`
  const target = parseDiscount(offer.discount_percentage)
  const isUpTo = Array.from(text.matchAll(UP_TO_PERCENT)).some(
    (m) => parseFloat(m[1]) === target
  )
  return { value, isUpTo }
}

function colomboDateKey(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: COLOMBO_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

function daysFromTodayColombo(dateString?: string | null): number | null {
  if (!dateString) return null
  const date = new Date(dateString)
  if (isNaN(date.getTime())) return null
  const day = (key: string) => Date.parse(`${key}T00:00:00Z`)
  return Math.round((day(colomboDateKey(date)) - day(colomboDateKey(new Date()))) / 86_400_000)
}

export function formatDate(dateString?: string | null, lang = 'en'): string {
  if (!dateString) return ''
  const date = new Date(dateString)
  if (isNaN(date.getTime())) return ''
  const localeMap: Record<string, string> = { en: 'en-LK', si: 'si-LK', ta: 'ta-LK' }
  return date.toLocaleDateString(localeMap[lang] || 'en-LK', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: COLOMBO_TZ,
  })
}

/** Valid through the whole of the valid_to day (Sri Lanka time). */
export function isExpired(validTo?: string | null): boolean {
  const days = daysFromTodayColombo(validTo)
  return days !== null && days < 0
}

export function isEndingSoon(validTo?: string | null): boolean {
  const days = daysFromTodayColombo(validTo)
  return days !== null && days >= 0 && days <= 7
}

export function daysLeft(validTo?: string | null): number | null {
  const days = daysFromTodayColombo(validTo)
  return days !== null && days >= 0 ? days : null
}

const PHYSICAL_SCOPES: LocationScope[] = [
  'EXPLICIT_BRANCH',
  'MULTIPLE_BRANCHES',
  'SELECTED_OUTLETS',
  'DISTRICT_REGION',
  'NATIONWIDE',
]

export function hasPhysicalLocations(offer: Offer): boolean {
  if (offer.location_scope === 'ONLINE') return false
  const validGeos = getValidGeoLocations(offer)
  if (validGeos.length > 0) return true
  if (displayMerchantLocation(offer)) return true
  if (offer.location_scope && PHYSICAL_SCOPES.includes(offer.location_scope)) return true
  return false
}

function asFiniteNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim()) {
    const n = Number(value)
    return Number.isFinite(n) ? n : undefined
  }
  return undefined
}

/** Normalize admin geo keys (latitude/formattedAddress) to public lat/address. */
export function normalizeGeoLocation(loc: NonNullable<Offer['geo_locations']>[number]): NonNullable<Offer['geo_locations']>[number] | null {
  const lat = asFiniteNumber(loc.lat ?? loc.latitude)
  const lng = asFiniteNumber(loc.lng ?? loc.longitude)
  if (lat === undefined || lng === undefined) return null
  const name = (loc.name || loc.branchName || loc.city || loc.district || '').trim() || undefined
  const address =
    (loc.address || loc.formattedAddress || loc.originalAddress || '').trim() || undefined
  return {
    ...loc,
    lat,
    lng,
    name,
    address,
  }
}

export function getValidGeoLocations(offer: Offer): NonNullable<Offer['geo_locations']> {
  if (!offer.geo_locations) return []
  return offer.geo_locations
    .map(normalizeGeoLocation)
    .filter((loc): loc is NonNullable<typeof loc> => loc != null)
}

/** Long T&C dumps / screenshot filenames sometimes land in merchant_location. */
export function isPollutedLocationText(value?: string | null): boolean {
  if (!value) return false
  const text = value.replace(/\s+/g, ' ').trim()
  if (!text) return false
  if (isJunkOfferLabel(text)) return true
  if (text.length < 100) return false
  return /terms\s*(and|&)\s*conditions|installment\s+plan|promotional\s+period|card\s+member/i.test(text)
}

export function displayMerchantLocation(offer: Offer): string | null {
  if (!offer.merchant_location || isPollutedLocationText(offer.merchant_location)) return null
  return cleanLocationText(offer.merchant_location) || null
}

function isMarkedTermChunk(text: string): boolean {
  // No \b after "Eg." — period is non-word so \b fails before a space.
  return /^(?:Eg\.|IMPORTANT\b|NOTE\b)/i.test(text)
}

export function splitTermsText(terms?: string | null): string[] {
  if (!terms?.trim()) return []
  const cleaned = terms
    .replace(/^HNB\s+INSTALLMENT\s+PROMOTION\s+TERMS(?:\s+AND\s+CONDITIONS)?\s*:?\s*/i, '')
    .replace(/^[A-Z][A-Z\s/&.-]{8,80}:\s*/u, '')
    .trim()
  // Split marked blocks first so "Eg." / "IMPORTANT" stay whole, then sentence-split the rest.
  const parts = cleaned
    .split(/(?=\bIMPORTANT\b)|(?=Eg\.)|(?=\bNOTE\b)/i)
    .flatMap((chunk) => {
      const trimmed = chunk.replace(/^[\s\-–—]+/, '').trim()
      if (!trimmed) return []
      if (isMarkedTermChunk(trimmed)) return [trimmed]
      return trimmed
        .split(/(?<=\.)\s+(?=[A-Z])|\n+/)
        .map((p) => p.trim())
        .filter((p) => p.length > 8)
    })
  return parts.length > 0 ? parts : [cleaned]
}

/** Keep Details to the short offer summary — strip Period/Eligibility/Installment dumps. */
export function presentOfferDescription(description?: string | null): string {
  if (!description?.trim()) return ''
  const text = decodeHtmlEntities(description).trim()
  const cut = text.split(
    /\n?\s*(?:Period|Eligibility|Locations?|Website|Special\s+Terms|General\s+Terms|HNB\s+INSTALLMENT)\s*:/i,
  )[0]
  const summary = (cut || '').trim()
  // Descriptions that are only Period/Eligibility metadata, or only punctuation ("…"),
  // have nothing to show and should not render an empty-looking Details card.
  if (!summary || /^(?:Period|Eligibility|Locations?|Website)\b/i.test(summary)) return ''
  if (!/[\p{L}\p{N}]/u.test(summary)) return ''
  return summary
}

export function formatInstallmentPlan(plan: {
  months: number
  interestRate?: number
  description?: string
}): string {
  if (plan.description?.trim()) return plan.description.trim()
  const rate = plan.interestRate ?? 0
  return rate === 0
    ? `${plan.months} months 0% installments`
    : `${plan.months} months at ${rate}%`
}

const ZERO_INTEREST = /(?<![\d.])0\s*%|\binterest[\s-]?free\b/i

/** Positive rupee amount for display. The API sends money as strings, and 0 means "not stated". */
export function formatLkr(value?: number | string | null): string | null {
  const amount = Number(value)
  return value != null && Number.isFinite(amount) && amount > 0
    ? `LKR ${amount.toLocaleString('en-LK')}`
    : null
}

export function getInstallmentPlans(offer: Offer): InstallmentPlan[] {
  return offer.installment_plans?.length
    ? offer.installment_plans
    : deriveInstallmentPlansFromText(offer.title, offer.description)
}

/**
 * Months (ascending) the bank offers at 0% interest. Plans whose own wording does
 * not say 0% are left out, because they carry a default interestRate of 0.
 */
export function getZeroInterestMonths(offer: Offer): number[] {
  const months = getInstallmentPlans(offer)
    .filter((p) => p.interestRate === 0 && (!p.description?.trim() || ZERO_INTEREST.test(p.description)))
    .map((p) => p.months)
  return [...new Set(months)].sort((a, b) => a - b)
}

/** Card types and networks the bank names, without repeats. */
export function getCardLabels(offer: Offer): string[] {
  const types = offer.card_eligibility?.cardTypes?.length
    ? offer.card_eligibility.cardTypes
    : (offer.card_type ?? '').split(',')
  const labels = [...types, ...(offer.card_eligibility?.networks ?? [])]
  return [...new Set(labels.map((label) => label.trim()).filter(Boolean))]
}

/** Recover installment months from title/description when structured plans are empty. */
export function deriveInstallmentPlansFromText(
  ...texts: Array<string | null | undefined>
): Array<{ months: number; interestRate: number; description: string }> {
  const blob = texts.filter(Boolean).join(' ')
  if (!blob.trim()) return []
  const zeroInterest = ZERO_INTEREST.test(blob)
  const months = new Set<number>()
  const patterns = [
    /\bup\s*to\s*0?(\d{1,2})\s*months?\b/gi,
    /\b0?(\d{1,2})\s*(?:&\s*|,\s*|\/\s*|and\s+)?0?(\d{1,2})?\s*months?\b/gi,
    /\b0?(\d{1,2})\s*[-\/]\s*0?(\d{1,2})\s*months?\b/gi,
  ]
  for (const re of patterns) {
    for (const match of blob.matchAll(re)) {
      for (let i = 1; i < match.length; i++) {
        const n = Number(match[i])
        if (Number.isFinite(n) && n >= 2 && n <= 60) months.add(n)
      }
    }
  }
  return [...months]
    .sort((a, b) => a - b)
    .map((m) => ({
      months: m,
      interestRate: zeroInterest ? 0 : 0,
      description: zeroInterest
        ? `${m} months 0% installments`
        : `${m} months installments`,
    }))
}

const UNPINNABLE_SCOPES = new Set(['ONLINE', 'NATIONWIDE', 'SELECTED_OUTLETS', 'UNRESOLVED'])

/**
 * The geocoder sometimes resolves "Colombo, Sri Lanka" to the city centre and
 * reports it as resolved. The API carries no precision flag, so a location whose
 * address is only a place name (no street, no number, at most two words) is
 * treated as area-level: never pinned, never given a distance, because that
 * would present a town centre as a branch. Mirrors the Flutter app's rule.
 */
export function isAreaLevelLocation(loc: { address?: string; name?: string }): boolean {
  const raw = (loc.address || loc.name || '').trim()
  if (!raw) return true
  const place = raw.replace(/,?\s*sri\s*lanka\s*$/i, '').trim()
  if (!place) return true
  return !/\d/.test(place) && !place.includes(',') && place.split(/\s+/).length <= 2
}

/** Locations that are a real branch address rather than just an area. */
export function getConfirmedBranches(offer: Offer): NonNullable<Offer['geo_locations']> {
  if (offer.location_precision === 'ONLINE' || offer.location_precision === 'NATIONWIDE') {
    return []
  }
  if (offer.location_scope && UNPINNABLE_SCOPES.has(offer.location_scope)) {
    return []
  }
  // Prefer street-level coords even when API stamps AREA from unnormalized geos.
  return getValidGeoLocations(offer).filter((loc) => !isAreaLevelLocation(loc))
}

/** Only offers with a confirmed branch may be pinned or given a distance. */
export function hasConfirmedBranch(offer: Offer): boolean {
  if (offer.location_precision === 'ONLINE' || offer.location_precision === 'NATIONWIDE') {
    return false
  }
  if (offer.location_scope && UNPINNABLE_SCOPES.has(offer.location_scope)) {
    return false
  }
  if (getConfirmedBranches(offer).length > 0) return true
  if (offer.location_precision === 'BRANCH') return getValidGeoLocations(offer).length > 0
  if (offer.location_precision === 'AREA') return false
  return false
}

/** The area-only place name (without the country), or null if there is a branch. */
export function getAreaOnlyLabel(offer: Offer): string | null {
  if (offer.location_precision === 'ONLINE' || offer.location_precision === 'NATIONWIDE') {
    return null
  }
  if (offer.location_scope && UNPINNABLE_SCOPES.has(offer.location_scope)) {
    return null
  }
  if (getConfirmedBranches(offer).length > 0) return null
  const geos = getValidGeoLocations(offer)
  if (geos.length === 0) return null
  const first = geos[0]
  return (first.address || first.name || '').replace(/,?\s*sri\s*lanka\s*$/i, '').trim() || null
}

/** Sri Lankan numbers in free text, however the bank spaced them, as "0XX XXX XXXX". */
export function extractPhoneNumbers(text?: string): string[] {
  if (!text) return []
  const phoneRegex =
    /(?<!\d)(?:\+94[\s-]?|0)(?:7[0-8]|11|2[1-8]|3[1-8]|4[1-7]|5[1-7]|6[3-7]|81|91)(?:[\s-]?\d){7}(?!\d)/g
  const numbers = (text.match(phoneRegex) ?? []).map((match) => {
    const digits = `0${match.replace(/\D/g, '').slice(-9)}`
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`
  })
  return [...new Set(numbers)]
}

export function cleanLocationText(text?: string): string {
  if (!text) return ''
  return text
    .replace(/,\s*Sri\s*Lanka/gi, '')
    .replace(/\s*-\s*Contact\s*No\s*:.*$/gi, '')
    .replace(/\s*Tel\s*:.*$/gi, '')
    .trim()
}

export function getConciseLocationLabel(offer: Offer): { text: string; isOnline: boolean; isNationwide: boolean } | null {
  if (offer.location_scope === 'ONLINE') {
    return { text: 'Online', isOnline: true, isNationwide: false }
  }
  if (offer.location_scope === 'NATIONWIDE') {
    return { text: 'Islandwide', isOnline: false, isNationwide: true }
  }

  const areaOnly = getAreaOnlyLabel(offer)
  if (areaOnly) {
    return { text: `Area only: ${areaOnly}`.slice(0, 28), isOnline: false, isNationwide: false }
  }

  const validGeos = getConfirmedBranches(offer)
  if (validGeos.length > 0) {
    const first = validGeos[0]
    const cityName = first.city || first.district || cleanLocationText(first.name || first.address)
    if (cityName) {
      if (validGeos.length > 1) {
        return { text: `${cityName.split(',')[0].slice(0, 16)} +${validGeos.length - 1}`, isOnline: false, isNationwide: false }
      }
      return { text: cityName.split(',')[0].slice(0, 20), isOnline: false, isNationwide: false }
    }
  }

  const merchantPlace = displayMerchantLocation(offer)
  if (merchantPlace) {
    // Multi-outlet lists use ; | or newline, while a single street address uses commas
    // (e.g. "No 49/16, Iceland Building, Galle Road, Colombo 03").
    const isStreetAddress =
      /^(?:no\.?\s*\d|#\s*\d|\d+[a-z]?[\s/,-])/i.test(merchantPlace) ||
      /\b(?:road|rd|street|st|avenue|ave|lane|ln|mawatha|building|plaza|floor|level|tower)\b/i.test(merchantPlace)

    if (isStreetAddress) {
      const addrParts = merchantPlace
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s && !/^sri\s+lanka$/i.test(s))
      const city = addrParts.length > 1 ? addrParts[addrParts.length - 1] : addrParts[0] || merchantPlace
      return { text: city.slice(0, 22), isOnline: false, isNationwide: false }
    }

    const parts = merchantPlace.split(/[,;\n|]/).map((s) => s.trim()).filter(Boolean)
    if (parts.length > 0) {
      const primary = parts[0]
      if (parts.length > 1) {
        return { text: `${primary.slice(0, 16)} +${parts.length - 1}`, isOnline: false, isNationwide: false }
      }
      return { text: primary.slice(0, 22), isOnline: false, isNationwide: false }
    }
  }

  if (offer.location_scope === 'MULTIPLE_BRANCHES') {
    return { text: 'Multiple Branches', isOnline: false, isNationwide: false }
  }
  if (offer.location_scope === 'SELECTED_OUTLETS') {
    return { text: 'Selected Outlets', isOnline: false, isNationwide: false }
  }

  return null
}


export function haversineDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLng = ((lng2 - lng1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

export function formatDistance(km: number): string {
  if (km < 1) {
    const meters = Math.round(km * 1000)
    return `${meters} m`
  }
  return `${km.toFixed(1)} km`
}

export type CardMatchResult = 'MATCH' | 'MISMATCH' | 'UNKNOWN'

export function matchCardEligibility(
  eligibility: CardEligibility | undefined,
  prefs: CardPreference
): CardMatchResult {
  if (!prefs.bank && !prefs.cardType && !prefs.network) return 'UNKNOWN'
  if (!eligibility) return 'UNKNOWN'

  const checks: boolean[] = []
  let hasAnyData = false

  if (prefs.bank) {
    hasAnyData = true
  }

  if (prefs.cardType && eligibility.cardTypes && eligibility.cardTypes.length > 0) {
    hasAnyData = true
    const typeMatch = eligibility.cardTypes.some((ct) =>
      ct.toLowerCase().includes(prefs.cardType!)
    )
    checks.push(typeMatch)
  }

  if (prefs.network && eligibility.networks && eligibility.networks.length > 0) {
    hasAnyData = true
    const netMatch = eligibility.networks.some((nw) =>
      nw.toLowerCase().includes(prefs.network!.toLowerCase())
    )
    checks.push(netMatch)
  }

  if (!hasAnyData || checks.length === 0) return 'UNKNOWN'
  return checks.every((c) => c) ? 'MATCH' : 'MISMATCH'
}

export function deriveCategories(offers: Offer[]): string[] {
  const set = new Set<string>()
  for (const offer of offers) {
    if (offer.category && offer.category.trim()) {
      set.add(offer.category.trim())
    }
  }
  return Array.from(set).sort()
}

export function deriveCardTypes(offers: Offer[]): string[] {
  const set = new Set<string>()
  for (const offer of offers) {
    if (offer.card_type && offer.card_type.trim()) {
      set.add(offer.card_type.trim())
    }
  }
  return Array.from(set).sort()
}

export function isValidUrl(url: string): boolean {
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

const HTML_ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }

/** The API occasionally passes through HTML entities from bank pages (e.g. &#x27;). */
export function decodeHtmlEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === '#') {
      const point = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10)
      return Number.isFinite(point) ? String.fromCodePoint(point) : match
    }
    return HTML_ENTITIES[code.toLowerCase()] ?? match
  })
}

export function getMerchantName(offer: Offer): string {
  const raw = decodeHtmlEntities(offer.merchant_name || offer.canonical_merchant || 'Unknown merchant')
  if (isJunkOfferLabel(raw)) {
    return decodeHtmlEntities(offer.canonical_merchant || 'Unknown merchant')
  }
  return raw
}

/** CMS screenshot filenames / Bing alts that should never be shown as titles. */
export function isJunkOfferLabel(value: string | undefined | null): boolean {
  const text = (value ?? '').replace(/\s+/g, ' ').trim()
  if (!text) return true
  if (/^Screenshot\b/i.test(text)) return true
  if (/\bwww\.bing\.com\b/i.test(text)) return true
  if (/^Image\s*\(\d+\)\s*$/i.test(text)) return true
  if (/^www$/i.test(text)) return true
  return false
}

/**
 * Prefer a human title; fall back to description / merchant when scrapers
 * promoted screenshot filenames into `title`.
 */
export function getDisplayTitle(offer: Offer): string {
  const title = decodeHtmlEntities(offer.title || '').trim()
  // Some banks title an offer with only the shop's name; the description says what it is.
  const isMerchantOnly = title.toLowerCase() === getMerchantName(offer).trim().toLowerCase()
  if (title && !isMerchantOnly && !isJunkOfferLabel(title)) return title

  const description = presentOfferDescription(offer.description)
  if (description) {
    const first = description.split(/(?<=[.!?])\s+|Offer valid on /i)[0]?.trim() ?? ''
    if (first && !isJunkOfferLabel(first)) {
      return first.length <= 140 ? first : `${first.slice(0, 137).trim()}…`
    }
  }

  if (isMerchantOnly) return title

  const merchant = getMerchantName(offer)
  return merchant !== 'Unknown merchant' ? `Offer at ${merchant}` : 'Bank card offer'
}

export function sortOffers(offers: Offer[], sortBy: string): Offer[] {
  const sorted = [...offers]
  switch (sortBy) {
    case 'endingSoon':
      return sorted.sort((a, b) => {
        const da = a.valid_to ? new Date(a.valid_to).getTime() : Infinity
        const db = b.valid_to ? new Date(b.valid_to).getTime() : Infinity
        return da - db
      })
    case 'discount':
      return sorted.sort(
        (a, b) => (parseDiscount(b.discount_percentage) ?? 0) - (parseDiscount(a.discount_percentage) ?? 0)
      )
    default:
      return sorted
  }
}

export function filterOffers(
  offers: Offer[],
  filters: {
    bank?: string
    category?: string
    cardType?: string
    locationScope?: string
    search?: string
  }
): Offer[] {
  return offers.filter((offer) => {
    if (filters.bank && offer.bank?.toLowerCase() !== filters.bank.toLowerCase()) return false
    if (filters.category && offer.category !== filters.category) return false
    if (filters.cardType && offer.card_type !== filters.cardType) return false
    if (filters.locationScope && offer.location_scope !== filters.locationScope) return false
    if (filters.search) {
      const q = filters.search.toLowerCase()
      const haystack = [
        offer.title,
        offer.merchant_name,
        offer.canonical_merchant,
        offer.bank,
        offer.category,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      if (!haystack.includes(q)) return false
    }
    return true
  })
}
