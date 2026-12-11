export interface CardEligibility {
  cardTypes?: string[]
  networks?: string[]
  includedCards?: string[]
  excludedCards?: string[]
  restrictions?: string[]
}

export interface GeoLocation {
  lat: number
  lng: number
  name?: string
  address?: string
  district?: string
  city?: string
  placeId?: string
  confidence?: number
  /** Admin/geo pipeline aliases — normalized before UI use. */
  latitude?: number
  longitude?: number
  branchName?: string
  formattedAddress?: string
  originalAddress?: string
}

export interface InstallmentPlan {
  months: number
  interestRate?: number
  minAmount?: number
  handlingFee?: number | null
  description?: string
}

export type LocationScope =
  | 'EXPLICIT_BRANCH'
  | 'MULTIPLE_BRANCHES'
  | 'SELECTED_OUTLETS'
  | 'DISTRICT_REGION'
  | 'NATIONWIDE'
  | 'ONLINE'
  | 'UNRESOLVED'
  | string

export type OfferStatus = 'active' | 'inactive' | 'expired' | string

/** Public discovery taxonomy. `/api/offers` is always BANK. */
export type OfferSourceType = 'BANK'

export type DiscountQualifier = 'EXACT' | 'UP_TO' | 'UNSPECIFIED'

export type LocationPrecision = 'BRANCH' | 'AREA' | 'ONLINE' | 'NATIONWIDE'

export interface Offer {
  id: string
  unique_id?: string
  bank: string
  source_url?: string
  title: string
  category?: string
  card_type?: string
  merchant_name?: string
  merchant_location?: string
  canonical_merchant?: string
  merchant_id?: string | null
  merchant_logo_url?: string | null
  bank_logo_url?: string | null
  location_scope?: LocationScope
  discount_percentage?: number | string
  valid_from?: string
  valid_to?: string
  card_eligibility?: CardEligibility
  geo_locations?: GeoLocation[]
  geo_status?: string
  db_status?: OfferStatus
  description?: string
  distance_km?: number
  matched_branch_name?: string | null
  matched_branch_address?: string | null
  terms?: string
  image_url?: string
  min_spend?: number | null
  max_discount?: number | null
  max_bill_value?: number | null
  booking_required?: boolean
  booking_phone?: string | null
  pdf_terms_url?: string | null
  installment_plans?: InstallmentPlan[]
  recurrence?: { type?: string; days?: string[]; description?: string } | null
  source_type?: OfferSourceType
  discount_qualifier?: DiscountQualifier
  location_precision?: LocationPrecision
}

export interface OfferDetail extends Offer {
  terms?: string
  description?: string
  images?: string[]
  physical_locations?: GeoLocation[]
}

export interface Merchant {
  id?: string | null
  slug?: string | null
  name: string
  logo_url?: string | null
  /** First published offer image (API); used when merchant has no logo_url. */
  cover_image_url?: string | null
  canonical_merchant?: string
  category?: string | null
  offer_count?: number
  bank_count?: number
  banks?: string[]
  aliases?: string[]
  observed_names?: string[]
  observed_scopes?: string[]
}

export interface Bank {
  id?: string
  name: string
  code?: string
  logo_url?: string | null
  /** Public `/api/banks` returns camelCase. */
  logoUrl?: string | null
  slug?: string
  activeOfferCount?: number
}

export interface ApiError {
  message: string
  status?: number
  code?: string
}

export interface CardPreference {
  bank?: string
  cardType?: 'credit' | 'debit' | ''
  network?: string
}

export interface PaginatedResponse<T> {
  data: T[]
  total?: number
  limit?: number
  offset?: number
  has_more?: boolean
}

/** Banner placements mirrored from admin consumer-engagement. */
export type BannerPlacement =
  | 'homepage-hero'
  | 'top-bar'
  | 'mobile-drawer'
  | 'offers-list'
  | 'offer-detail'

export type BannerType = 'PROMOTIONAL' | 'FEATURED_OFFERS' | 'MIXED'
export type FeaturedMode = 'MANUAL' | 'HIGHEST_DISCOUNT' | 'RECENTLY_PUBLISHED' | 'NEARBY'

/** Compact offer on FEATURED_OFFERS banners (snake_case matches public offers). */
export interface BannerFeaturedOffer {
  id: string
  unique_id: string
  title: string
  bank: string
  category?: string | null
  merchant_name?: string | null
  merchant_logo_url?: string | null
  bank_logo_url?: string | null
  discount_percentage?: string | null
  image_url?: string | null
  valid_from?: string | null
  valid_to?: string | null
  discount_qualifier?: DiscountQualifier
}

/**
 * Public banner payload. Date windows are enforced server-side.
 * FEATURED_OFFERS includes resolved `offers` for carousel expansion.
 */
export interface PublicBanner {
  id: string
  title: string
  subtitle?: string | null
  imageUrl?: string | null
  ctaText?: string | null
  ctaUrl?: string | null
  placement: BannerPlacement | string
  priority?: number
  targetAudience?: string | null
  bannerType?: BannerType
  badgeText?: string | null
  featuredMode?: FeaturedMode | null
  featuredLimit?: number
  backgroundColor?: string | null
  textColor?: string | null
  offers?: BannerFeaturedOffer[]
  activeFrom?: string | null
  activeTo?: string | null
}

export interface FeedbackQuestionOption {
  id: string
  label: string
}

export interface FeedbackQuestion {
  id: string
  type: 'single' | 'text'
  required: boolean
  prompt: string
  options?: FeedbackQuestionOption[]
  maxLength?: number
}

export interface PublicSubmitOfferPrompt {
  show: boolean
  title: string
  body: string
  ctaText: string
  ctaUrl: string
  cooldownDays: number | null
  thresholdMetric?: string
  threshold?: number
  currentValue?: number
  mode?: 'feedback'
  questions?: FeedbackQuestion[]
}

export type SiteEffectType =
  | 'none'
  | 'snow'
  | 'sparkle'
  | 'confetti'
  | 'hearts'
  | 'lanterns'

export type SiteEffectIntensity = 'low' | 'medium' | 'high'
export type SiteEffectScope = 'homepage' | 'sitewide'

/** Evaluated seasonal overlay from GET /api/site-effects. */
export interface PublicSiteEffect {
  show: boolean
  effectType: SiteEffectType
  intensity: SiteEffectIntensity
  scope: SiteEffectScope
  label?: string | null
}
