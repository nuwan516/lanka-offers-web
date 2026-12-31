'use client'

import Link from 'next/link'

import { OfferImage } from '@/features/offers/components/offer-image'
import { useI18n } from '@/i18n'
import { getBankInfo, isUsableLogoUrl, resolveBankLogoSrc } from '@/lib/banks'
import type { Merchant } from '@/types'

const MAX_BANK_MARKS = 4

/** One shop in the directory: its picture first, then its name, offers and banks. */
export function MerchantTile({ merchant }: { merchant: Merchant }) {
  const { t } = useI18n()
  const slug = merchant.slug || merchant.canonical_merchant || merchant.name
  const banks = merchant.banks ?? []
  const image = [merchant.logo_url, merchant.cover_image_url].find((url) => isUsableLogoUrl(url))

  return (
    <Link href={`/merchants/${encodeURIComponent(slug)}`} className="group block h-full">
      <div className="overflow-hidden rounded-xl border border-border shadow-card transition-[border-color,box-shadow] duration-200 group-hover:border-primary/40 group-hover:shadow-elevated">
        <OfferImage
          imageUrl={image}
          alt={merchant.name}
          name={merchant.name}
          className="aspect-[4/3] transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
      <h3 className="mt-3 line-clamp-2 text-sm leading-snug font-bold text-foreground group-hover:text-primary sm:text-base">
        {merchant.name}
      </h3>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
        {merchant.offer_count != null ? (
          <p className="text-sm text-muted-foreground">{t('merchants.activeOffers', { count: merchant.offer_count })}</p>
        ) : null}
        {banks.length > 0 ? (
          <span
            role="img"
            aria-label={`${t('merchants.availableWith')} ${banks.map((code) => getBankInfo(code)?.name ?? code).join(', ')}`}
            className="flex items-center gap-1"
          >
            {banks.slice(0, MAX_BANK_MARKS).map((code) => {
              const src = resolveBankLogoSrc(code, null)
              return src ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={code} src={src} alt="" className="size-5 rounded-sm bg-white object-contain" />
              ) : null
            })}
            {banks.length > MAX_BANK_MARKS ? (
              <span className="text-xs text-muted-foreground">+{banks.length - MAX_BANK_MARKS}</span>
            ) : null}
          </span>
        ) : null}
      </div>
    </Link>
  )
}

/** A row of shops: scrolls sideways on phones, a grid on wider screens. */
export function MerchantShelf({ merchants }: { merchants: Merchant[] }) {
  return (
    <ul className="no-scrollbar -mx-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-4 sm:gap-5 sm:overflow-visible sm:px-0">
      {merchants.map((m) => (
        <li key={m.id || m.slug || m.name} className="w-40 shrink-0 snap-start sm:w-auto">
          <MerchantTile merchant={m} />
        </li>
      ))}
    </ul>
  )
}
