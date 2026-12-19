'use client'

import Link from 'next/link'
import { ArrowRight, Hourglass } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { useI18n } from '@/i18n'

interface ComingSoonPageProps {
  titleKey: string
  bodyKey: string
}

export function ComingSoonPage({ titleKey, bodyKey }: ComingSoonPageProps) {
  const { t } = useI18n()

  return (
    <div className="container-page py-10 lg:py-14">
      <div className="page-hero mx-auto max-w-2xl space-y-4 p-6 sm:p-10">
        <p className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary-soft px-3 py-1 text-xs font-bold tracking-wide text-primary uppercase">
          <Hourglass className="size-3.5" aria-hidden="true" />
          {t('comingSoon.badge')}
        </p>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">
          {t(titleKey)}
        </h1>
        <p className="max-w-xl text-base leading-relaxed text-pretty text-muted-foreground">{t(bodyKey)}</p>
        <Button asChild variant="accent" size="lg" className="font-bold">
          <Link href="/explore">
            {t('comingSoon.cta')}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </div>
  )
}
