'use client'

import Link from 'next/link'
import { ArrowRight, MapPin } from 'lucide-react'
import { useMemo } from 'react'

import { Button } from '@/components/ui/button'
import { SectionHeader } from '@/components/shared/section-header'
import { useI18n } from '@/i18n'
import { useReferenceData } from '@/hooks/use-reference-data'
import { BANKS, resolveBankLogoSrc } from '@/lib/banks'

const PILLARS = ['verified', 'location', 'privacy', 'languages'] as const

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
      <section className="relative overflow-hidden rounded-2xl bg-primary-fill text-white">
        <div className="relative grid gap-10 p-6 sm:p-10 lg:p-14">
          <div className="max-w-2xl space-y-5">
            <nav aria-label={t('nav.breadcrumb')} className="flex items-center gap-1.5 text-xs font-medium text-white/75">
              <Link href="/" className="hover:text-white">
                {t('nav.home')}
              </Link>
              <span aria-hidden="true">/</span>
              <span className="text-white">{t('about.title')}</span>
            </nav>
            <p className="border-l-[3px] border-accent pl-3 text-sm font-semibold">{t('about.eyebrow')}</p>
            <h1 className="font-display text-3xl leading-tight font-bold tracking-tight text-balance sm:text-4xl lg:text-5xl">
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

        </div>
      </section>

      <section aria-labelledby="about-pillars-heading" className="space-y-6">
        <SectionHeader
          id="about-pillars-heading"
          title={t('about.pillarsTitle')}
          className="[&_h2]:sm:text-3xl"
        />
        <p className="-mt-3 max-w-2xl text-sm leading-relaxed text-pretty text-muted-foreground sm:text-base">
          {t('about.pillarsSubtitle')}
        </p>
        <div className="grid gap-x-10 gap-y-6 border-t border-border pt-5 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((pillar) => (
            <div
              key={pillar}
              className="space-y-1.5"
            >
              <h3 className="font-display text-base font-bold tracking-tight">{t(`about.pillar.${pillar}.title`)}</h3>
              <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
                {t(`about.pillar.${pillar}.body`)}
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
        <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border lg:grid-cols-5">
          {bankRows.map((bank) => (
            <li key={bank.code} className="bg-card">
              <Link
                href={`/banks/${bank.code}`}
                className="flex h-full items-center gap-3 p-4 transition-colors duration-200 hover:bg-surface"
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
                <span className="min-w-0 text-sm leading-snug font-semibold text-foreground">
                  {bank.name}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="border-t border-border pt-6">
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-3xl space-y-2">
            <h2 className="font-display text-xl font-bold tracking-tight sm:text-2xl">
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
