'use client'

import Link from 'next/link'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Heart,
  ExternalLink,
  CreditCard,
  MapPin,
  FileText,
  ChevronRight,
  Globe,
  Phone,
  Navigation,
  Store,
} from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { ErrorState } from '@/components/shared/error-state'
import { BankBadge } from '@/components/shared/bank-badge'
import { DiscountLabel } from '@/components/shared/discount-badge'
import { LocationScopeBadge } from '@/components/shared/location-scope-badge'
import { useI18n } from '@/i18n'
import { useSavedOffers } from '@/hooks/use-saved-offers'
import { fetchOffer, fetchOffers } from '@/services/api/offers'
import {
  daysLeft,
  formatLkr,
  getCardLabels,
  getDiscountPresentation,
  getInstallmentPlans,
  getZeroInterestMonths,
  isExpired,
  formatDate,
  getMerchantName,
  isValidUrl,
  getConfirmedBranches,
  getAreaOnlyLabel,
  extractPhoneNumbers,
  cleanLocationText,
  getDisplayTitle,
  displayMerchantLocation,
  splitTermsText,
  presentOfferDescription,
  formatInstallmentPlan,
  isPollutedLocationText,
} from '@/lib/offers'
import { cn } from '@/lib/utils'
import type { Offer, OfferDetail } from '@/types'
import { OfferImage } from '@/features/offers'

export function OfferDetailPage({ params }: { params?: { id?: string } }) {
  const routerParams = useParams<{ id?: string }>()
  const id = params?.id ?? routerParams?.id
  const { t, lang } = useI18n()
  const router = useRouter()
  const searchParams = useSearchParams()
  const { isSaved, toggleSave, setDealAlert } = useSavedOffers()

  const [offer, setOffer] = useState<OfferDetail | null>(null)
  const [siblingOffers, setSiblingOffers] = useState<Offer[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    if (!id) return
    let cancelled = false
    setLoading(true)
    setError(null)

    fetchOffer(id)
      .then((data) => {
        if (cancelled) return
        setOffer(data)
        setLoading(false)
      })
      .catch((err: Error) => {
        if (cancelled) return
        setError(err)
        setLoading(false)
      })

    const bank = searchParams?.get('bank')
    const search = searchParams?.get('search')
    fetchOffers({ limit: 200, bank: bank || undefined, search: search || undefined })
      .then((data) => {
        if (cancelled) return
        setSiblingOffers(data)
      })
      .catch(() => {})

    return () => {
      cancelled = true
    }
  }, [id, searchParams])

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-4 px-4 py-6 sm:px-6 lg:py-8">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="aspect-[16/9] w-full rounded-2xl" />
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-24 w-full rounded-2xl" />
      </div>
    )
  }

  if (error || !offer) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 lg:py-8">
        <ErrorState
          title={t('offer.notFound')}
          hint={t('offer.notFoundHint')}
          onRetry={() => router.push('/explore')}
        />
      </div>
    )
  }

  const saved = isSaved(offer.id)
  const merchant = getMerchantName(offer)
  const title = getDisplayTitle(offer)
  const dealMeta = { title, merchantName: merchant }
  const discount = getDiscountPresentation(offer)
  const geoLocations = getConfirmedBranches(offer)
  const areaOnly = getAreaOnlyLabel(offer)
  const eligibility = offer.card_eligibility
  const merchantPlace = displayMerchantLocation(offer)
  const effectiveTerms =
    offer.terms?.trim() ||
    (isPollutedLocationText(offer.merchant_location) ? offer.merchant_location : undefined)
  const termBullets = splitTermsText(effectiveTerms)
  // The terms are left out: the numbers there are usually the bank's own call centre.
  const phones = extractPhoneNumbers([offer.booking_phone, offer.merchant_location].filter(Boolean).join(' '))
  const shopPhone = phones.at(0)
  const description = presentOfferDescription(offer.description)
  const remaining = daysLeft(offer.valid_to)
  const plans = getInstallmentPlans(offer)
  const zeroMonths = getZeroInterestMonths(offer)
  const cards = getCardLabels(offer)
  const hasCardNotes =
    !!eligibility &&
    ((eligibility.includedCards?.length ?? 0) > 0 ||
      (eligibility.excludedCards?.length ?? 0) > 0 ||
      (eligibility.restrictions?.length ?? 0) > 0)

  let location: string | null = merchantPlace
  if (offer.location_scope === 'ONLINE') location = t('location.online')
  else if (offer.location_scope === 'NATIONWIDE') location = t('location.nationwide')
  else if (areaOnly) location = t('location.areaOnly', { area: areaOnly })
  else if (geoLocations.length > 1) location = t('offer.branchMany', { count: geoLocations.length })

  // Only what the bank states: a fact without a value is left out.
  const facts: Array<[label: string, value: ReactNode]> = [
    [t('offer.minSpend'), formatLkr(offer.min_spend)],
    [t('offer.maxBill'), formatLkr(offer.max_bill_value)],
    [t('offer.maxDiscount'), formatLkr(offer.max_discount)],
    [
      t('offer.instalments'),
      zeroMonths.length > 0 && zeroMonths.length === new Set(plans.map((p) => p.months)).size
        ? t('offer.zeroMonths', { months: zeroMonths.join(', ') })
        : plans.map(formatInstallmentPlan).join(', '),
    ],
    [t('offer.eligibleCards'), cards.join(', ') || t('offer.eligibilityIncomplete')],
    [t('offer.location'), location],
    [t('offer.validFrom'), formatDate(offer.valid_from, lang)],
    [t('offer.validUntil'), formatDate(offer.valid_to, lang)],
    [
      t('offer.validDays'),
      offer.recurrence?.days?.length
        ? offer.recurrence.days.map((day) => day[0].toUpperCase() + day.slice(1).toLowerCase()).join(', ')
        : offer.recurrence?.description,
    ],
  ]

  const currentIndex = siblingOffers.findIndex((o) => o.id === offer.id)
  const prevOffer = currentIndex > 0 ? siblingOffers[currentIndex - 1] : null
  const nextOffer = currentIndex >= 0 && currentIndex < siblingOffers.length - 1 ? siblingOffers[currentIndex + 1] : null

  const sourceLink =
    offer.source_url && isValidUrl(offer.source_url) ? (
      <Button variant="accent" asChild className="w-full font-bold">
        <a href={offer.source_url} target="_blank" rel="noopener noreferrer">
          <ExternalLink className="size-4" aria-hidden="true" />
          {t('offer.viewSource')}
        </a>
      </Button>
    ) : null

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 pb-28 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-500 sm:px-6 lg:py-8 lg:pb-8">
      <nav aria-label={t('nav.breadcrumb')} className="mb-4 flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/explore" className="shrink-0 hover:text-foreground">
          {t('nav.explore')}
        </Link>
        <ChevronRight className="size-3 shrink-0" aria-hidden="true" />
        <span className="truncate text-foreground">{merchant}</span>
      </nav>

      <div className="mb-6 grid overflow-hidden rounded-2xl border border-border bg-card md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <OfferImage
          imageUrl={offer.image_url}
          alt={`${merchant} promotion`}
          priority
          className="aspect-[16/10] border-b border-border md:aspect-auto md:min-h-72 md:border-r md:border-b-0"
        />
        <div className="flex flex-col justify-center gap-3 p-5 sm:p-7">
          {offer.bank ? <BankBadge bankName={offer.bank} logoUrl={offer.bank_logo_url} className="text-sm" /> : null}
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-balance sm:text-3xl">{merchant}</h1>
            {title !== merchant ? (
              <p className="leading-relaxed text-pretty text-muted-foreground">{title}</p>
            ) : null}
          </div>
          <DiscountLabel offer={offer} size="lg" variant="text" />
          {remaining !== null ? (
            <p className={cn('text-sm font-semibold', remaining <= 7 ? 'text-warning' : 'text-success')}>
              {remaining === 0 ? t('offer.lastDay') : t('offer.daysLeft', { count: remaining })}
            </p>
          ) : null}
          {discount ? <p className="text-xs leading-relaxed text-muted-foreground">{t('offer.discountNote')}</p> : null}
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18.5rem]">
        <div className="min-w-0 space-y-4">
          {isExpired(offer.valid_to) && (
            <p role="status" className="rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {t('offer.expiredNotice')}
            </p>
          )}

          <section aria-labelledby="facts-heading" className="rounded-2xl border border-border bg-card p-5">
            <h2 id="facts-heading" className="mb-4 font-display text-base font-bold">
              {t('offer.keyFacts')}
            </h2>
            <dl className="grid grid-cols-2 gap-x-6">
              {facts
                .filter(([, value]) => value)
                .map(([label, value]) => (
                  <div key={label} className="border-t border-border py-3">
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="mt-0.5 line-clamp-3 font-semibold break-words text-foreground">{value}</dd>
                  </div>
                ))}
            </dl>
          </section>

          {description && description !== title && (
            <section className="rounded-2xl border border-border bg-card p-5">
              <h2 className="mb-2 font-display text-base font-bold">{t('offer.description')}</h2>
              <p className="text-sm leading-relaxed text-pretty whitespace-pre-line text-muted-foreground">
                {description}
              </p>
            </section>
          )}

          {hasCardNotes && eligibility && (
            <section className="rounded-2xl border border-border bg-card p-5">
              <h2 className="mb-3 flex items-center gap-2 font-display text-base font-bold">
                <CreditCard className="size-4 text-primary" aria-hidden="true" />
                {t('offer.eligibleCards')}
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {cards.map((card) => (
                  <Badge key={card} variant="outline" className="text-xs">
                    {card}
                  </Badge>
                ))}
                {eligibility.includedCards?.map((card) => (
                  <Badge key={card} variant="outline" className="text-xs">
                    {card}
                  </Badge>
                ))}
              </div>
              {(eligibility.excludedCards?.length ?? 0) > 0 && (
                <div className="mt-3">
                  <p className="mb-1.5 text-xs font-medium text-foreground">{t('offer.notValidFor')}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {eligibility.excludedCards!.map((card) => (
                      <Badge key={card} variant="secondary" className="text-xs">
                        {card}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
              {(eligibility.restrictions?.length ?? 0) > 0 && (
                <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                  {eligibility.restrictions!.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              )}
            </section>
          )}

          <LocationSection
            offer={offer}
            merchant={merchant}
            geoLocations={geoLocations}
            areaOnly={areaOnly}
            phones={phones}
            merchantPlace={merchantPlace}
          />

          {termBullets.length > 0 && (
            <section className="rounded-2xl border border-border bg-card p-5">
              <h2 className="mb-3 flex items-center gap-2 font-display text-base font-bold">
                <FileText className="size-4 text-primary" aria-hidden="true" />
                {t('offer.terms')}
              </h2>
              <Separator className="mb-3" />
              <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
                {termBullets.map((line, i) => (
                  <li key={i} className="whitespace-pre-line">
                    {line}
                  </li>
                ))}
              </ul>
              {offer.pdf_terms_url && isValidUrl(offer.pdf_terms_url) && (
                <Button variant="outline" size="sm" asChild className="mt-4">
                  <a href={offer.pdf_terms_url} target="_blank" rel="noopener noreferrer" className="gap-1.5">
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                    {t('offer.viewPdfTerms')}
                  </a>
                </Button>
              )}
            </section>
          )}

          {(prevOffer || nextOffer) && (
            <div className="flex items-center justify-between gap-2 border-t pt-4">
              <Button
                variant="ghost"
                size="sm"
                disabled={!prevOffer}
                onClick={() => {
                  if (!prevOffer) return
                  const qs = searchParams?.toString()
                  router.push(`/offers/${prevOffer.id}${qs ? `?${qs}` : ''}`)
                }}
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
                {t('offer.previous')}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={!nextOffer}
                onClick={() => {
                  if (!nextOffer) return
                  const qs = searchParams?.toString()
                  router.push(`/offers/${nextOffer.id}${qs ? `?${qs}` : ''}`)
                }}
              >
                {t('offer.next')}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            </div>
          )}
        </div>

        <aside className="hidden h-fit space-y-2.5 rounded-2xl border border-border bg-card p-5 lg:sticky lg:top-24 lg:block">
          {sourceLink}
          {shopPhone ? (
            <Button variant="outline" asChild className="w-full">
              <a href={`tel:${shopPhone.replace(/\s/g, '')}`}>
                <Phone className="size-4" aria-hidden="true" />
                {t('offer.call', { phone: shopPhone })}
              </a>
            </Button>
          ) : null}
          <Button
            variant="outline"
            onClick={() => toggleSave(offer.id, dealMeta)}
            className="w-full"
            aria-pressed={saved}
          >
            <Heart className={saved ? 'fill-primary text-primary' : ''} aria-hidden="true" />
            {saved ? t('offer.saved') : t('offer.save')}
          </Button>
          <Button variant="outline" onClick={() => setDealAlert(offer.id, dealMeta)} className="w-full">
            <Bell className="size-4" aria-hidden="true" />
            {t('offer.setDealAlert')}
          </Button>
        </aside>
      </div>

      {/* Sits just above the floating mobile dock (about 5.5rem tall on phones). */}
      <div className="glass-bar fixed inset-x-0 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-30 border-t border-border/70 p-3 shadow-elevated md:bottom-0 lg:hidden">
        <div className="mx-auto flex max-w-5xl items-center gap-2">
          <Button
            variant={saved ? 'default' : 'outline'}
            onClick={() => toggleSave(offer.id, dealMeta)}
            aria-pressed={saved}
            aria-label={saved ? t('offer.saved') : t('offer.save')}
          >
            <Heart className={saved ? 'fill-current' : ''} aria-hidden="true" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setDealAlert(offer.id, dealMeta)}
            aria-label={t('offer.setDealAlert')}
          >
            <Bell className="size-4" aria-hidden="true" />
          </Button>
          {shopPhone ? (
            <Button variant="outline" size="icon" asChild>
              <a href={`tel:${shopPhone.replace(/\s/g, '')}`} aria-label={t('offer.call', { phone: shopPhone })}>
                <Phone className="size-4" aria-hidden="true" />
              </a>
            </Button>
          ) : null}
          {offer.source_url && isValidUrl(offer.source_url) ? (
            <Button asChild variant="accent" className="min-w-0 flex-1 font-bold">
              <a href={offer.source_url} target="_blank" rel="noopener noreferrer">
                {t('offer.viewSource')}
                <ExternalLink className="size-4" aria-hidden="true" />
              </a>
            </Button>
          ) : (
            <Button asChild className="min-w-0 flex-1">
              <Link href="/explore">{t('nav.explore')}</Link>
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

function PhoneList({ phones }: { phones: string[] }) {
  const { t } = useI18n()
  if (phones.length === 0) return null
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 border-t pt-3 text-xs">
      <span className="flex items-center gap-1 font-medium text-muted-foreground">
        <Phone className="size-3" aria-hidden="true" />
        {t('offer.contact')}
      </span>
      {phones.map((phone) => (
        <a
          key={phone}
          href={`tel:${phone.replace(/\s+/g, '')}`}
          className="inline-flex items-center rounded-md border bg-card px-2 py-0.5 font-mono text-foreground transition-colors hover:text-primary"
        >
          {phone}
        </a>
      ))}
    </div>
  )
}

function LocationSection({
  offer,
  merchant,
  geoLocations,
  areaOnly,
  phones,
  merchantPlace,
}: {
  offer: OfferDetail
  merchant: string
  geoLocations: NonNullable<Offer['geo_locations']>
  areaOnly: string | null
  phones: string[]
  merchantPlace: string | null
}) {
  const { t } = useI18n()

  if (offer.location_scope === 'ONLINE') {
    return (
      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="mb-2 flex items-center gap-2 font-display text-base font-bold">
          <Globe className="size-4 text-primary" aria-hidden="true" />
          {t('location.online')}
        </h2>
        <p className="text-sm leading-relaxed text-pretty text-muted-foreground">{t('offer.onlineNote')}</p>
        {offer.source_url && isValidUrl(offer.source_url) && (
          <Button variant="outline" size="sm" asChild className="mt-3">
            <a href={offer.source_url} target="_blank" rel="noopener noreferrer" className="gap-1.5">
              <ExternalLink className="size-3.5" aria-hidden="true" />
              {t('offer.redeemOnline')}
            </a>
          </Button>
        )}
      </section>
    )
  }

  if (geoLocations.length > 0) {
    return (
      <section className="rounded-2xl border border-border bg-card p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-base font-bold">
            <MapPin className="size-4 text-primary" aria-hidden="true" />
            {geoLocations.length === 1
              ? t('offer.branchOne')
              : t('offer.branchMany', { count: geoLocations.length })}
          </h2>
          {offer.location_scope && <LocationScopeBadge scope={offer.location_scope} />}
        </div>
        <div className="space-y-2">
          {geoLocations.map((loc, i) => {
            const branchTitle = loc.name ? cleanLocationText(loc.name) : loc.city || merchant
            return (
              <div
                key={i}
                className="flex flex-col gap-2 rounded-xl border bg-muted/30 p-3 text-sm transition-colors hover:bg-muted/50 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 font-medium text-foreground">
                    <Store className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span className="truncate">{branchTitle}</span>
                  </div>
                  {loc.address && <p className="mt-0.5 pl-5 text-xs break-words text-muted-foreground">{loc.address}</p>}
                </div>
                <Button variant="outline" size="sm" asChild className="h-8 shrink-0 self-start sm:self-center">
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${loc.lat},${loc.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-primary"
                  >
                    <Navigation className="size-3" aria-hidden="true" />
                    {t('offer.viewMap')}
                  </a>
                </Button>
              </div>
            )
          })}
        </div>
        {merchantPlace && (
          <div className="mt-3 border-t pt-3 text-xs text-muted-foreground">
            <p className="mb-1 font-medium text-foreground">{t('offer.outletNotes')}</p>
            <p className="leading-relaxed whitespace-pre-line">{merchantPlace}</p>
          </div>
        )}
        <PhoneList phones={phones} />
      </section>
    )
  }

  if (areaOnly) {
    return (
      <section className="rounded-2xl border border-border bg-card p-5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-base font-bold">
            <MapPin className="size-4 text-primary" aria-hidden="true" />
            {t('location.areaOnly', { area: areaOnly })}
          </h2>
          {offer.location_scope && <LocationScopeBadge scope={offer.location_scope} />}
        </div>
        <p className="text-sm leading-relaxed text-pretty text-muted-foreground">{t('offer.areaOnlyNote')}</p>
        {merchantPlace && (
          <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-foreground">{merchantPlace}</p>
        )}
      </section>
    )
  }

  if (offer.location_scope === 'NATIONWIDE') {
    return (
      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="mb-2 flex items-center gap-2 font-display text-base font-bold">
          <Globe className="size-4 text-primary" aria-hidden="true" />
          {t('location.nationwide')}
        </h2>
        <p className="text-sm leading-relaxed text-pretty text-muted-foreground">{t('offer.nationwideNote')}</p>
        {merchantPlace && (
          <div className="mt-2.5 rounded-xl bg-muted/30 p-2.5 text-xs text-muted-foreground">
            <p className="mb-0.5 font-medium text-foreground">{t('offer.participatingOutlets')}</p>
            <p className="whitespace-pre-line">{merchantPlace}</p>
          </div>
        )}
        <Button variant="outline" size="sm" asChild className="mt-3">
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(merchant + ' Sri Lanka')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="gap-1.5"
          >
            <Navigation className="size-3.5" aria-hidden="true" />
            {t('offer.openInMaps')}
          </a>
        </Button>
      </section>
    )
  }

  if (merchantPlace) {
    const outletChips =
      offer.location_scope === 'MULTIPLE_BRANCHES' || offer.location_scope === 'SELECTED_OUTLETS'
        ? merchantPlace
            .split(/(?:\r?\n|,\s*|•|;)+/)
            .map((s) => s.trim())
            .filter((s) => s.length > 1)
        : []
    const showAsChips = outletChips.length >= 2 && outletChips.every((s) => s.length <= 60)

    return (
      <section className="rounded-2xl border border-border bg-card p-5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-base font-bold">
            <MapPin className="size-4 text-primary" aria-hidden="true" />
            {t('offer.participatingOutlets')}
          </h2>
          {offer.location_scope && <LocationScopeBadge scope={offer.location_scope} />}
        </div>
        {showAsChips ? (
          <ul className="flex flex-wrap gap-2">
            {outletChips.map((outlet, i) => (
              <li
                key={`${outlet}-${i}`}
                className="inline-flex items-center gap-1.5 rounded-sm border border-border/80 bg-muted/40 px-3 py-1.5 text-xs font-medium text-foreground sm:text-sm"
              >
                <MapPin className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                {outlet}
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-xl bg-muted/40 p-3 text-sm leading-relaxed text-foreground">
            <p className="font-medium whitespace-pre-line">{merchantPlace}</p>
          </div>
        )}
        <PhoneList phones={phones} />
        <Button variant="outline" size="sm" asChild className="mt-3">
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(merchant + ' ' + (showAsChips ? outletChips[0] : merchantPlace) + ' Sri Lanka')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="gap-1.5"
          >
            <Navigation className="size-3.5" aria-hidden="true" />
            {t('offer.openInMaps')}
          </a>
        </Button>
      </section>
    )
  }

  return null
}
