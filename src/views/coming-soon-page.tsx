'use client'

import Link from 'next/link'
import { useI18n } from '@/i18n'

interface ComingSoonPageProps {
  titleKey: string
  bodyKey: string
}

export function ComingSoonPage({ titleKey, bodyKey }: ComingSoonPageProps) {
  const { t } = useI18n()

  return (
    <div className="mx-auto flex max-w-lg flex-col items-start gap-4 px-4 py-16">
      <p className="rounded-full border border-border/80 bg-card px-3 py-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {t('comingSoon.badge')}
      </p>
      <h1 className="text-3xl font-extrabold tracking-tight">{t(titleKey)}</h1>
      <p className="text-muted-foreground">{t(bodyKey)}</p>
      <Link
        href="/explore"
        className="inline-flex h-10 items-center rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground"
      >
        {t('comingSoon.cta')}
      </Link>
    </div>
  )
}
