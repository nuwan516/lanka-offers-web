'use client'

import Link from 'next/link'
import { Ban, BarChart3, BellRing, Smartphone, UserX, Wallet } from 'lucide-react'

import { PageHeader } from '@/components/shared/page-header'
import { useI18n } from '@/i18n'

const NOT_DONE = [
  { key: 'notAccounts', icon: UserX },
  { key: 'notProfiling', icon: Ban },
  { key: 'notSell', icon: Wallet },
] as const

const PROCESSED = [
  { key: 'collectLocal', icon: Smartphone },
  { key: 'collectDevice', icon: BellRing },
  { key: 'collectAggregate', icon: BarChart3 },
] as const

const SECTIONS = ['summary', 'notCollect', 'collect', 'location', 'contact'] as const

export function PrivacyPage() {
  const { t } = useI18n()

  const heading = (key: (typeof SECTIONS)[number]) => (
    <h2 id={`${key}-title`} className="font-display text-xl font-bold tracking-tight sm:text-2xl">
      {t(`privacy.${key}Title`)}
    </h2>
  )
  const section = 'scroll-mt-24 space-y-4'
  const body = 'max-w-prose text-base leading-relaxed text-pretty text-foreground/85'

  return (
    <div className="container-page space-y-8 py-6 lg:py-8">
      <PageHeader title={t('privacy.title')} subtitle={t('privacy.updated')} />

      <div className="grid gap-8 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-12">
        <nav aria-label={t('privacy.contents')} className="hidden lg:block">
          <div className="sticky top-24">
            <p className="px-3 pb-2 text-sm font-bold">{t('privacy.contents')}</p>
            <ul className="border-l border-border">
              {SECTIONS.map((key) => (
                <li key={key}>
                  <a
                    href={`#${key}`}
                    className="-ml-px block border-l-2 border-transparent px-3 py-2 text-sm text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
                  >
                    {t(`privacy.${key}Title`)}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </nav>

        <div className="max-w-4xl min-w-0 space-y-10">
          <section id="summary" aria-labelledby="summary-title" className="scroll-mt-24 space-y-2 rounded-2xl bg-primary-soft p-5 sm:p-7">
            {heading('summary')}
            <p className="text-base leading-relaxed text-pretty sm:text-lg">{t('privacy.summaryBody')}</p>
          </section>

          <section id="notCollect" aria-labelledby="notCollect-title" className={section}>
            {heading('notCollect')}
            <ul className="grid gap-4 sm:grid-cols-3">
              {NOT_DONE.map(({ key, icon: Icon }) => (
                <li key={key} className="rounded-xl border border-border bg-card p-5 shadow-card">
                  <Icon className="size-6 text-primary" aria-hidden="true" />
                  <h3 className="mt-3 font-bold">{t(`privacy.${key}Label`)}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-pretty text-muted-foreground">{t(`privacy.${key}`)}</p>
                </li>
              ))}
            </ul>
          </section>

          <section id="collect" aria-labelledby="collect-title" className={section}>
            {heading('collect')}
            <ul className="divide-y divide-border rounded-xl border border-border bg-card shadow-card">
              {PROCESSED.map(({ key, icon: Icon }) => (
                <li key={key} className="flex gap-4 p-5">
                  <Icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
                  <div className="grid min-w-0 flex-1 gap-1 sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-6">
                    <h3 className="font-bold">{t(`privacy.${key}Label`)}</h3>
                    <p className="text-sm leading-relaxed text-pretty text-muted-foreground">{t(`privacy.${key}`)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section id="location" aria-labelledby="location-title" className={section}>
            {heading('location')}
            <p className={body}>{t('privacy.locationBody')}</p>
          </section>

          <section id="contact" aria-labelledby="contact-title" className={section}>
            {heading('contact')}
            <p className={body}>{t('privacy.contactBody')}</p>
            <Link href="/about" className="inline-block text-sm font-semibold text-primary underline-offset-4 hover:underline">
              {t('nav.about')}
            </Link>
          </section>
        </div>
      </div>
    </div>
  )
}
