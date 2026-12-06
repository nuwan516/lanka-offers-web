/**
 * Single-entity badge priority for list/grid offer cards.
 * Detail pages may show more than one mark; cards show exactly one.
 *
 * Stage 1 resolves merchant → bank → generic. product_brand is reserved
 * for a later stage without rewriting call sites.
 */
export const BADGE_PRIORITY = ['product_brand', 'merchant', 'bank'] as const

export type BadgePriorityKind = (typeof BADGE_PRIORITY)[number]

export type OfferBadgeSource = {
  kind: BadgePriorityKind | 'generic'
  logoUrl?: string | null
  label: string
  bankCode?: string | null
}

export function resolveOfferCardBadge(input: {
  merchantLogoUrl?: string | null
  merchantName?: string | null
  bankLogoUrl?: string | null
  bankCode?: string | null
  bankName?: string | null
  /** Reserved — Stage 1 ignores. */
  productBrandLogoUrl?: string | null
  productBrandName?: string | null
  priority?: readonly BadgePriorityKind[]
}): OfferBadgeSource {
  const order = input.priority ?? BADGE_PRIORITY
  for (const kind of order) {
    if (kind === 'product_brand') {
      if (input.productBrandLogoUrl) {
        return {
          kind,
          logoUrl: input.productBrandLogoUrl,
          label: input.productBrandName?.trim() || 'Brand',
        }
      }
      continue
    }
    if (kind === 'merchant') {
      if (input.merchantLogoUrl) {
        return {
          kind,
          logoUrl: input.merchantLogoUrl,
          label: input.merchantName?.trim() || 'Merchant',
        }
      }
      continue
    }
    if (kind === 'bank') {
      if (input.bankLogoUrl) {
        return {
          kind,
          logoUrl: input.bankLogoUrl,
          label: input.bankName?.trim() || input.bankCode || 'Bank',
          bankCode: input.bankCode,
        }
      }
      // Bank without logo still wins as a monogram mark over generic.
      if (input.bankCode || input.bankName) {
        return {
          kind: 'bank',
          logoUrl: null,
          label: input.bankName?.trim() || input.bankCode || 'Bank',
          bankCode: input.bankCode,
        }
      }
    }
  }
  return { kind: 'generic', logoUrl: null, label: 'Offer' }
}
