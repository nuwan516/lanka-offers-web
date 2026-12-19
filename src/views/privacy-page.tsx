'use client'

import Link from 'next/link'
import { FileText } from 'lucide-react'

import { BrandLogo } from '@/components/shared/brand-logo'
import { useI18n } from '@/i18n'

const SECTIONS = [
  { key: 'summary', items: ['summaryBody'] },
  { key: 'collect', items: ['collectLocal', 'collectDevice', 'collectAggregate'] },
  { key: 'notCollect', items: ['notAccounts', 'notProfiling', 'notSell'] },
  { key: 'location', items: ['locationBody'] },
  { key: 'contact', items: ['contactBody'] },
] as const

export function PrivacyPage() {
  const { t } = useI18n()

  return (
    <div className="container-page space-y-6 py-6 lg:py-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="page-hero p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <FileText className="size-6" aria-hidden="true" />
            </span>
            <div className="space-y-1.5">
              <nav aria-label={t('nav.breadcrumb')} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Link href="/" className="hover:text-foreground">
                  {t('nav.home')}
                </Link>
                <span aria-hidden="true">/</span>
                <span className="font-medium text-foreground">{t('privacy.title')}</span>
              </nav>
              <h1 className="font-display text-3xl font-extrabold tracking-tight">{t('privacy.title')}</h1>
              <p className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                <BrandLogo size={14} className="rounded-sm" />
                {t('privacy.updated')}
              </p>
            </div>
          </div>
        </header>

        {SECTIONS.map((section, i) => (
          <section
            key={section.key}
            className="surface-panel space-y-3 p-5 sm:p-7"
            aria-labelledby={`privacy-${section.key}`}
          >
            <h2 id={`privacy-${section.key}`} className="font-display text-lg font-bold tracking-tight">
              <span className="mr-2 text-primary">{String(i + 1).padStart(2, '0')}</span>
              {t(`privacy.${section.key}Title`)}
            </h2>
            {section.items.length === 1 ? (
              <p className="text-sm leading-relaxed text-pretty text-foreground/85">{t(`privacy.${section.items[0]}`)}</p>
            ) : (
              <ul className="space-y-2.5">
                {section.items.map((item) => (
                  <li key={item} className="flex gap-3 text-sm leading-relaxed text-pretty text-foreground/85">
                    <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
                    {t(`privacy.${item}`)}
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}

        <p className="text-center">
          <Link href="/about" className="text-sm font-semibold text-primary hover:underline">
            {t('nav.about')}
          </Link>
        </p>
      </div>
    </div>
  )
}
