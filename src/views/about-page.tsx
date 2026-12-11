'use client'

import Link from 'next/link'
import { ArrowRight, CheckCircle2, Globe, MapPin, ShieldCheck, Sparkles } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { useI18n } from '@/i18n'
import { useReferenceData } from '@/hooks/use-reference-data'
import { BANKS, resolveBankLogoSrc } from '@/lib/banks'

export function AboutPage() {
  const { t } = useI18n()
  const { banks } = useReferenceData()

  const bankRows = useMemo(() => {
    const byCode = new Map(banks.map((b) => [(b.code ?? b.name).toLowerCase(), b] as const))
    return BANKS.map((b) => {
      const api = byCode.get(b.code)
      return {
        ...b,
        count: api?.activeOfferCount,
        logoSrc: resolveBankLogoSrc(b.code, api?.logo_url ?? api?.logoUrl),
      }
    })
  }, [banks])

  const pillars = [
    {
      icon: CheckCircle2,
      title: t('about.pillar.verified.title'),
      body: t('about.pillar.verified.body'),
      accent: 'bg-rose-50 text-[#c8102e] dark:bg-rose-950/50 dark:text-rose-400',
    },
    {
      icon: MapPin,
      title: t('about.pillar.location.title'),
      body: t('about.pillar.location.body'),
      accent: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400',
    },
    {
      icon: ShieldCheck,
      title: t('about.pillar.privacy.title'),
      body: t('about.pillar.privacy.body'),
      accent: 'bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-400',
    },
    {
      icon: Globe,
      title: t('about.pillar.languages.title'),
      body: t('about.pillar.languages.body'),
      accent: 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400',
    },
  ]

  return (
    <div className="space-y-10 pb-12 sm:space-y-14 sm:pb-16">
      <section className="w-full rounded-b-[1.75rem] bg-gradient-to-r from-[#c8102e] via-[#ea580c] to-[#f59e0b] text-white shadow-elevated sm:rounded-b-[2.5rem]">
        <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
          <nav aria-label={t('nav.breadcrumb')} className="mb-4 text-xs font-medium text-white/80 sm:text-sm">
            <Link href="/" className="hover:text-white hover:underline">
              {t('nav.home')}
            </Link>
            <span aria-hidden="true"> / </span>
            <span className="text-white">{t('about.title')}</span>
          </nav>

          <div className="max-w-3xl space-y-4">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/20 px-3 py-1 text-[11px] font-semibold tracking-[0.14em] text-white/95 uppercase backdrop-blur-sm">
              <Sparkles className="size-3.5 text-accent" aria-hidden="true" />
              {t('about.eyebrow')}
            </p>
            <h1 className="font-display text-3xl leading-tight font-extrabold tracking-tight text-balance sm:text-4xl lg:text-5xl">
              {t('about.heroTitle')}
            </h1>
            <p className="text-base leading-relaxed text-white/90 sm:text-lg">
              {t('about.heroSubtitle')}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button asChild size="lg" variant="accent" className="rounded-full px-6 font-bold shadow-md">
                <Link href="/explore">
                  {t('home.hero.cta')}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="rounded-full border-white/35 bg-white/10 px-6 font-semibold text-white backdrop-blur-sm hover:bg-white/20 hover:text-white"
              >
                <Link href="/nearby">
                  <MapPin className="size-4" aria-hidden="true" />
                  {t('home.nearbyCta')}
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] space-y-12 px-4 sm:space-y-16 sm:px-6 lg:px-8">
        <section aria-labelledby="pillars-heading" className="space-y-5">
          <div className="max-w-2xl space-y-2">
            <h2 id="pillars-heading" className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              {t('about.pillarsTitle')}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {t('about.pillarsSubtitle')}
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {pillars.map((pillar) => (
              <div
                key={pillar.title}
                className="space-y-3 rounded-2xl border border-border/80 bg-card p-5 shadow-card"
              >
                <span
                  className={`inline-flex size-11 items-center justify-center rounded-xl ${pillar.accent}`}
                >
                  <pillar.icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="font-display text-base font-bold text-foreground">{pillar.title}</h3>
                <p className="text-sm leading-6 text-muted-foreground">{pillar.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="about-banks-heading" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="max-w-2xl space-y-1.5">
              <h2 id="about-banks-heading" className="font-display text-2xl font-bold tracking-tight">
                {t('about.banksTitle')}
              </h2>
              <p className="text-sm text-muted-foreground sm:text-base">
                {t('about.banksSubtitle')}
              </p>
            </div>
            <Button variant="ghost" size="sm" asChild className="text-primary hover:bg-primary-soft">
              <Link href="/explore">
                {t('common.viewAll')}
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </div>

          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
            {bankRows.map((b) => (
              <li key={b.code}>
                <Link
                  href={`/banks/${b.code}`}
                  className="flex h-full flex-col rounded-2xl border border-border/80 bg-card p-4 shadow-card transition-all hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-elevated"
                >
                  <AboutBankLogo short={b.short} logoSrc={b.logoSrc} />
                  <span className="mt-3 text-sm font-semibold text-foreground">{b.name}</span>
                  {b.count !== undefined ? (
                    <span className="mt-0.5 text-xs text-muted-foreground">
                      {b.count > 0 ? t('bank.activeOffers', { count: b.count }) : t('bank.noActive')}
                    </span>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-labelledby="about-transparency-heading"
          className="rounded-[1.5rem] border border-border/80 bg-card p-6 shadow-card sm:p-8"
        >
          <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-center">
            <div className="space-y-3">
              <h2 id="about-transparency-heading" className="font-display text-xl font-bold tracking-tight sm:text-2xl">
                {t('about.transparencyTitle')}
              </h2>
              <p className="text-sm leading-6 text-muted-foreground sm:text-base">
                {t('about.transparencyBody')}
              </p>
              <p className="text-xs text-muted-foreground">{t('footer.disclaimer')}</p>
            </div>
            <div className="flex flex-wrap gap-3 lg:justify-end">
              <Button asChild variant="outline" className="rounded-full">
                <Link href="/privacy">{t('footer.privacy')}</Link>
              </Button>
              <Button asChild className="rounded-full">
                <Link href="/explore">
                  {t('nav.explore')}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

function AboutBankLogo({ short, logoSrc }: { short: string; logoSrc: string | null }) {
  const [broken, setBroken] = useState(false)
  if (logoSrc && !broken) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={logoSrc}
        alt=""
        aria-hidden="true"
        className="h-8 w-12 rounded-lg bg-card object-contain"
        onError={() => setBroken(true)}
      />
    )
  }
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-8 w-fit min-w-12 items-center justify-center rounded-lg bg-primary-soft px-2 text-xs font-bold tracking-wide text-primary"
    >
      {short}
    </span>
  )
}
