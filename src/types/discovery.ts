/**
 * Future mixed discovery feed. Bank offers remain on `/api/offers`;
 * this shape is for `/api/discovery` and content-agnostic UI shells.
 */

export type DiscoveryItemType = 'OFFER' | 'EVENT' | 'PLACE' | 'BUSINESS'

export type DiscoverySourceType = 'BANK' | 'MERCHANT' | 'SPONSORED' | 'OFFICIAL_PARTNER'

export type DiscoveryDiscountQualifier = 'EXACT' | 'UP_TO' | 'UNSPECIFIED'

export type DiscoveryLocationPrecision = 'BRANCH' | 'AREA' | 'ONLINE' | 'NATIONWIDE'

export interface DiscoveryItem {
  id: string
  type: DiscoveryItemType
  source_type: DiscoverySourceType
  title: string
  subtitle?: string | null
  href: string
  image_url?: string | null
  category?: string | null
  bank?: string | null
  discount_percentage?: string | number | null
  discount_qualifier?: DiscoveryDiscountQualifier | null
  location_precision?: DiscoveryLocationPrecision | null
  valid_to?: string | null
}

export interface DiscoveryFeedResponse {
  items: DiscoveryItem[]
  total: number
  limit: number
  offset: number
  /** Stage 1 note from the API; safe to ignore in UI. */
  note?: string
}

export interface DiscoveryFeedQuery {
  type?: DiscoveryItemType
  limit?: number
  offset?: number
}
