'use client'

import Link from 'next/link'
import { useI18n } from '@/i18n'

export function PrivacyPage() {
  const { t } = useI18n()

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6">
      <header className="space-y-2">
        <p className="text-sm font-medium text-muted-foreground">
          <Link href="/" className="hover:text-foreground">
            {t('nav.home')}
          </Link>
          <span aria-hidden="true"> / </span>
          {t('privacy.title')}
        </p>
        <h1 className="text-3xl font-extrabold tracking-tight">{t('privacy.title')}</h1>
        <p className="text-muted-foreground">{t('privacy.updated')}</p>
      </header>

      <section className="space-y-3 text-sm leading-6 text-foreground/90">
        <h2 className="text-lg font-semibold">{t('privacy.summaryTitle')}</h2>
        <p>{t('privacy.summaryBody')}</p>
      </section>

      <section className="space-y-3 text-sm leading-6 text-foreground/90">
        <h2 className="text-lg font-semibold">{t('privacy.collectTitle')}</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>{t('privacy.collectLocal')}</li>
          <li>{t('privacy.collectDevice')}</li>
          <li>{t('privacy.collectAggregate')}</li>
        </ul>
      </section>

      <section className="space-y-3 text-sm leading-6 text-foreground/90">
        <h2 className="text-lg font-semibold">{t('privacy.notCollectTitle')}</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>{t('privacy.notAccounts')}</li>
          <li>{t('privacy.notProfiling')}</li>
          <li>{t('privacy.notSell')}</li>
        </ul>
      </section>

      <section className="space-y-3 text-sm leading-6 text-foreground/90">
        <h2 className="text-lg font-semibold">{t('privacy.locationTitle')}</h2>
        <p>{t('privacy.locationBody')}</p>
      </section>

      <section className="space-y-3 text-sm leading-6 text-foreground/90">
        <h2 className="text-lg font-semibold">{t('privacy.contactTitle')}</h2>
        <p>{t('privacy.contactBody')}</p>
      </section>
    </div>
  )
}
