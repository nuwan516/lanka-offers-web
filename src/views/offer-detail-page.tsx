'use client'

import Link from 'next/link'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Heart,
  ExternalLink,
  Calendar,
  CreditCard,
  MapPin,
  FileText,
  ChevronRight,
  Globe,
  Phone,
  Navigation,
  Store,
} from 'lucide-react'
import { useEffect, useState } from 'react'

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
  getDiscountPresentation,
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
  deriveInstallmentPlansFromText,
  isPollutedLocationText,
} from '@/lib/offers'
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
  const phones = extractPhoneNumbers(
    [offer.merchant_location, offer.booking_phone, offer.terms].filter(Boolean).join(' ')
  )
  const installmentPlans =
    offer.installment_plans && offer.installment_plans.length > 0
      ? offer.installment_plans
      : deriveInstallmentPlansFromText(offer.title, offer.description)
  const hasSpendFacts =
    offer.min_spend != null || offer.max_bill_value != null || offer.max_discount != null
  const hasEligibility =
    !!eligibility &&
    ((eligibility.cardTypes?.length ?? 0) > 0 ||
      (eligibility.networks?.length ?? 0) > 0 ||
      (eligibility.includedCards?.length ?? 0) > 0 ||
      (eligibility.excludedCards?.length ?? 0) > 0 ||
      (eligibility.restrictions?.length ?? 0) > 0)

  const currentIndex = siblingOffers.findIndex((o) => o.id === offer.id)
  const prevOffer = currentIndex > 0 ? siblingOffers[currentIndex - 1] : null
  const nextOffer = currentIndex >= 0 && currentIndex < siblingOffers.length - 1 ? siblingOffers[currentIndex + 1] : null

  const sourceLink =
    offer.source_url && isValidUrl(offer.source_url) ? (
      <Button variant="outline" asChild className="w-full">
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

      <div className="mb-6 overflow-hidden rounded-[1.5rem] border border-border/70 bg-card shadow-card">
        <div className="relative">
          <OfferImage
            imageUrl={offer.image_url}
            alt={`${merchant} promotion`}
            priority
            className="rounded-none aspect-[16/9] sm:aspect-[21/9]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/25 to-transparent"
          />
          <div className="absolute top-4 right-4">
            <DiscountLabel offer={offer} size="lg" variant="badge" />
          </div>
        </div>
        <div className="space-y-3 p-5 sm:p-6">
          {offer.bank ? (
            <BankBadge bankName={offer.bank} logoUrl={offer.bank_logo_url} />
          ) : null}
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-balance sm:text-3xl">
              {merchant}
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">{title}</p>
          </div>
          {discount ? (
            <DiscountLabel offer={offer} size="lg" variant="text" className="text-gradient-brand" />
          ) : null}
          {(offer.valid_from || offer.valid_to || offer.recurrence?.days?.length || offer.recurrence?.description) && (
            <div className="space-y-1 text-sm text-muted-foreground">
              {offer.valid_from ? (
                <p className="inline-flex items-center gap-1.5">
                  <Calendar className="size-4 shrink-0 text-primary" aria-hidden="true" />
                  <span>
                    {t('offer.validFrom')}{' '}
                    <span className="font-medium text-foreground">{formatDate(offer.valid_from, lang)}</span>
                  </span>
                </p>
              ) : null}
              {offer.valid_to ? (
                <p className="inline-flex items-center gap-1.5">
                  <Calendar className="size-4 shrink-0 text-primary" aria-hidden="true" />
                  <span>
                    {t('offer.validUntil')}{' '}
                    <span className="font-medium text-foreground">{formatDate(offer.valid_to, lang)}</span>
                  </span>
                </p>
              ) : null}
              {offer.recurrence?.days && offer.recurrence.days.length > 0 ? (
                <p className="pl-6 capitalize">
                  {offer.recurrence.days.map((d) => d.toLowerCase()).join(', ')}
                </p>
              ) : offer.recurrence?.description ? (
                <p className="pl-6">{offer.recurrence.description}</p>
              ) : null}
            </div>
          )}
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18.5rem]">
        <div className="min-w-0 space-y-4">
          {isExpired(offer.valid_to) && (
            <p role="status" className="rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {t('offer.expiredNotice')}
            </p>
          )}

          {presentOfferDescription(offer.description) && (
            <section className="rounded-2xl border border-border/80 bg-card p-5 shadow-card">
              <h2 className="mb-2 font-display text-base font-bold">{t('offer.description')}</h2>
              <p className="text-sm leading-relaxed text-pretty whitespace-pre-line text-muted-foreground">
                {presentOfferDescription(offer.description)}
              </p>
            </section>
          )}

          {(hasSpendFacts || installmentPlans.length > 0) && (
            <section className="rounded-2xl border border-border/80 bg-card p-5 shadow-card">
              <h2 className="mb-3 font-display text-base font-bold">{t('offer.conditions')}</h2>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {offer.min_spend != null && (
                  <li>
                    {t('offer.minSpend')}: LKR {Number(offer.min_spend).toLocaleString('en-LK')}
                  </li>
                )}
                {offer.max_bill_value != null && (
                  <li>
                    {t('offer.maxBill')}: LKR {Number(offer.max_bill_value).toLocaleString('en-LK')}
                  </li>
                )}
                {offer.max_discount != null && (
                  <li>
                    {t('offer.maxDiscount')}: LKR {Number(offer.max_discount).toLocaleString('en-LK')}
                  </li>
                )}
                {installmentPlans.map((plan, i) => (
                  <li key={`${plan.months}-${i}`}>{formatInstallmentPlan(plan)}</li>
                ))}
              </ul>
            </section>
          )}

          {hasEligibility && eligibility && (
            <section className="rounded-2xl border border-border/80 bg-card p-5 shadow-card">
              <h2 className="mb-3 flex items-center gap-2 font-display text-base font-bold">
                <CreditCard className="size-4 text-primary" aria-hidden="true" />
                {t('offer.eligibleCards')}
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {eligibility.cardTypes?.map((ct) => (
                  <Badge key={ct} variant="outline" className="text-xs capitalize">
                    {ct}
                  </Badge>
                ))}
                {eligibility.networks?.map((n) => (
                  <Badge key={n} variant="outline" className="text-xs uppercase">
                    {n}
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
            <section className="rounded-2xl border border-border/80 bg-card p-5 shadow-card">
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

        <aside className="hidden h-fit space-y-4 rounded-2xl border border-border/80 bg-card p-5 shadow-card lg:sticky lg:top-24 lg:block">
          {discount ? (
            <div className="flex flex-col items-start gap-2">
              <DiscountLabel offer={offer} size="lg" variant="badge" />
              <p className="text-xs text-muted-foreground">{t('offer.discountNote')}</p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">{title}</p>
          )}
          <Button
            variant={saved ? 'default' : 'outline'}
            onClick={() => toggleSave(offer.id, dealMeta)}
            className="w-full rounded-full"
            aria-pressed={saved}
          >
            <Heart className={saved ? 'fill-current' : ''} aria-hidden="true" />
            {saved ? t('offer.saved') : t('offer.save')}
          </Button>
          <Button
            variant="outline"
            onClick={() => setDealAlert(offer.id, dealMeta)}
            className="w-full rounded-full"
          >
            <Bell className="size-4" aria-hidden="true" />
            {t('offer.setDealAlert')}
          </Button>
          {(offer.valid_from || offer.valid_to || offer.recurrence?.days?.length || offer.recurrence?.description) && (
            <div className="space-y-1.5 text-xs text-muted-foreground">
              {offer.valid_from ? (
                <p className="flex items-center gap-1.5">
                  <Calendar className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {t('offer.validFrom')}{' '}
                    <span className="font-medium text-foreground">{formatDate(offer.valid_from, lang)}</span>
                  </span>
                </p>
              ) : null}
              {offer.valid_to ? (
                <p className="flex items-center gap-1.5">
                  <Calendar className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {t('offer.validUntil')}{' '}
                    <span className="font-medium text-foreground">{formatDate(offer.valid_to, lang)}</span>
                  </span>
                </p>
              ) : null}
              {offer.recurrence?.days && offer.recurrence.days.length > 0 ? (
                <p className="capitalize">{offer.recurrence.days.map((d) => d.toLowerCase()).join(', ')}</p>
              ) : offer.recurrence?.description ? (
                <p>{offer.recurrence.description}</p>
              ) : null}
            </div>
          )}
          {sourceLink}
        </aside>
      </div>

      {/* Sits just above the floating mobile dock (about 5.5rem tall on phones). */}
      <div className="glass-bar fixed inset-x-0 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-30 border-t border-border/70 p-3 shadow-elevated md:bottom-0 lg:hidden">
        <div className="mx-auto flex max-w-5xl items-center gap-2">
          <Button
            variant={saved ? 'default' : 'outline'}
            onClick={() => toggleSave(offer.id, dealMeta)}
            className="rounded-full"
            aria-pressed={saved}
            aria-label={saved ? t('offer.saved') : t('offer.save')}
          >
            <Heart className={saved ? 'fill-current' : ''} aria-hidden="true" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="rounded-full"
            onClick={() => setDealAlert(offer.id, dealMeta)}
            aria-label={t('offer.setDealAlert')}
          >
            <Bell className="size-4" aria-hidden="true" />
          </Button>
          {offer.source_url && isValidUrl(offer.source_url) ? (
            <Button asChild variant="accent" className="min-w-0 flex-1 rounded-full font-bold">
              <a href={offer.source_url} target="_blank" rel="noopener noreferrer">
                {t('offer.viewSource')}
                <ExternalLink className="size-4" aria-hidden="true" />
              </a>
            </Button>
          ) : (
            <Button asChild className="min-w-0 flex-1 rounded-full">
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
      <section className="rounded-2xl border border-border/80 bg-card p-5 shadow-card">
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
      <section className="rounded-2xl border border-border/80 bg-card p-5 shadow-card">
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
      <section className="rounded-2xl border border-border/80 bg-card p-5 shadow-card">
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
      <section className="rounded-2xl border border-border/80 bg-card p-5 shadow-card">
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
      <section className="rounded-2xl border border-border/80 bg-card p-5 shadow-card">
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
                className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-muted/40 px-3 py-1.5 text-xs font-medium text-foreground sm:text-sm"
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
