'use client'

import Link from 'next/link'
import { ArrowRight, CheckCircle2, Globe, MapPin, ShieldCheck } from 'lucide-react'
import { useMemo } from 'react'

import { Button } from '@/components/ui/button'
import { BrandLogo } from '@/components/shared/brand-logo'
import { SectionHeader } from '@/components/shared/section-header'
import { useI18n } from '@/i18n'
import { useReferenceData } from '@/hooks/use-reference-data'
import { BANKS, resolveBankLogoSrc } from '@/lib/banks'
import { cn } from '@/lib/utils'

const PILLARS = [
  { key: 'verified', icon: CheckCircle2, tone: 'bank-tone-0' },
  { key: 'location', icon: MapPin, tone: 'bank-tone-2' },
  { key: 'privacy', icon: ShieldCheck, tone: 'bank-tone-3' },
  { key: 'languages', icon: Globe, tone: 'bank-tone-1' },
] as const

export function AboutPage() {
  const { t } = useI18n()
  const { banks } = useReferenceData()

  const bankRows = useMemo(() => {
    const byCode = new Map(banks.map((b) => [(b.code ?? b.name).toLowerCase(), b] as const))
    return BANKS.map((b) => ({
      ...b,
      logoSrc: resolveBankLogoSrc(b.code, byCode.get(b.code)?.logo_url ?? byCode.get(b.code)?.logoUrl),
    }))
  }, [banks])

  return (
    <div className="container-page space-y-12 py-8 sm:space-y-16 sm:py-12">
      <section className="relative overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-primary-fill via-[#d81b3a] to-[#e85d04] text-white shadow-elevated sm:rounded-[2rem]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-10 size-72 rounded-full bg-accent/30 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -left-16 size-80 rounded-full bg-black/25 blur-3xl"
        />

        <div className="relative grid gap-10 p-6 sm:p-10 lg:grid-cols-[1.25fr_auto] lg:items-center lg:p-14">
          <div className="max-w-2xl space-y-5">
            <nav aria-label={t('nav.breadcrumb')} className="flex items-center gap-1.5 text-xs font-medium text-white/75">
              <Link href="/" className="hover:text-white">
                {t('nav.home')}
              </Link>
              <span aria-hidden="true">/</span>
              <span className="text-white">{t('about.title')}</span>
            </nav>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] font-bold tracking-[0.14em] text-white uppercase backdrop-blur-sm">
              <BrandLogo size={14} className="rounded-sm" />
              {t('about.eyebrow')}
            </p>
            <h1 className="font-display text-3xl leading-tight font-extrabold tracking-tight text-balance sm:text-4xl lg:text-5xl">
              {t('about.heroTitle')}
            </h1>
            <p className="text-base leading-relaxed text-white/90 sm:text-lg">{t('about.heroSubtitle')}</p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Button asChild size="lg" variant="accent" className="font-bold">
                <Link href="/explore">
                  {t('home.hero.cta')}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/35 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              >
                <Link href="/nearby">
                  <MapPin className="size-4" aria-hidden="true" />
                  {t('home.nearbyCta')}
                </Link>
              </Button>
            </div>
          </div>

          {/* Decorative stack of offer cards drawn in CSS only; no image requests. */}
          <div aria-hidden="true" className="relative hidden h-64 w-72 lg:block">
            <div className="absolute top-10 right-2 h-44 w-56 -rotate-6 rounded-2xl bg-white/15 p-3 backdrop-blur-sm">
              <div className="h-20 rounded-xl bg-white/25" />
              <div className="mt-3 h-3 w-28 rounded-full bg-white/40" />
              <div className="mt-2 h-3 w-36 rounded-full bg-white/25" />
            </div>
            <div className="absolute top-4 left-2 h-48 w-60 rotate-3 rounded-2xl bg-card p-3 text-foreground shadow-elevated">
              <div className="relative h-24 overflow-hidden rounded-xl bg-gradient-to-br from-primary-soft via-muted to-accent-soft">
                <span className="absolute top-2 left-2 rounded-full bg-primary-fill px-2.5 py-1 text-[11px] font-extrabold text-primary-fill-foreground">
                  30% off
                </span>
                <span className="absolute right-2 bottom-2 flex size-7 items-center justify-center rounded-full bg-card/90 text-primary">
                  <HeartMark />
                </span>
              </div>
              <div className="mt-3 h-3.5 w-32 rounded-full bg-foreground/80" />
              <div className="mt-2 h-3 w-44 rounded-full bg-muted-foreground/40" />
              <div className="mt-2 h-3 w-28 rounded-full bg-muted-foreground/30" />
            </div>
            <div className="absolute -top-1 right-10 rotate-12 rounded-full bg-accent px-3 py-1.5 font-display text-xs font-black tracking-wide text-accent-foreground uppercase shadow-lg">
              {t('home.hero.badge')}
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="about-pillars-heading" className="space-y-6">
        <SectionHeader
          id="about-pillars-heading"
          eyebrow={t('app.name')}
          title={t('about.pillarsTitle')}
          className="[&_h2]:sm:text-3xl"
        />
        <p className="-mt-3 max-w-2xl text-sm leading-relaxed text-pretty text-muted-foreground sm:text-base">
          {t('about.pillarsSubtitle')}
        </p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((pillar) => (
            <div
              key={pillar.key}
              className="surface-panel group space-y-3 p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-elevated"
            >
              <span className={cn('bank-tone inline-flex size-11 items-center justify-center rounded-2xl', pillar.tone)}>
                <pillar.icon className="size-5" aria-hidden="true" />
              </span>
              <h3 className="font-display text-base font-bold tracking-tight">{t(`about.pillar.${pillar.key}.title`)}</h3>
              <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
                {t(`about.pillar.${pillar.key}.body`)}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="about-banks-heading" className="space-y-6">
        <SectionHeader id="about-banks-heading" title={t('about.banksTitle')} className="[&_h2]:sm:text-3xl" />
        <p className="-mt-3 max-w-2xl text-sm leading-relaxed text-pretty text-muted-foreground sm:text-base">
          {t('about.banksSubtitle')}
        </p>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {bankRows.map((bank) => (
            <li key={bank.code}>
              <Link
                href={`/banks/${bank.code}`}
                className="surface-panel group flex items-center gap-3 p-3.5 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-elevated"
              >
                {bank.logoSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={bank.logoSrc}
                    alt=""
                    className="size-9 shrink-0 rounded-xl bg-card object-contain p-1"
                  />
                ) : (
                  <span className="bank-tone flex size-9 shrink-0 items-center justify-center rounded-xl text-[10px] font-bold">
                    {bank.short}
                  </span>
                )}
                <span className="min-w-0 text-sm leading-snug font-semibold text-foreground group-hover:text-primary">
                  {bank.name}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="surface-panel relative overflow-hidden p-6 sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-20 size-64 rounded-full bg-accent-soft/70 blur-3xl dark:bg-accent/10"
        />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-3xl space-y-2">
            <h2 className="font-display text-xl font-extrabold tracking-tight sm:text-2xl">
              {t('about.transparencyTitle')}
            </h2>
            <p className="text-sm leading-relaxed text-pretty text-muted-foreground sm:text-base">
              {t('about.transparencyBody')}
            </p>
          </div>
          <Button asChild className="shrink-0">
            <Link href="/privacy">{t('footer.privacy')}</Link>
          </Button>
        </div>
      </section>
    </div>
  )
}

function HeartMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden="true">
      <path d="M12 21s-7.5-4.7-9.3-9.1C1.2 8.2 3.6 4.5 7.4 4.5c2 0 3.6 1.1 4.6 2.6 1-1.5 2.6-2.6 4.6-2.6 3.8 0 6.2 3.7 4.7 7.4C19.5 16.3 12 21 12 21z" />
    </svg>
  )
}
