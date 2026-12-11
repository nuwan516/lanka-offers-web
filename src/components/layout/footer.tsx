'use client'

import Link from 'next/link'
import { BrandLogo } from '@/components/shared/brand-logo'
import { useI18n } from '@/i18n'

export function Footer() {
  const { t } = useI18n()

  return (
    <footer className="mt-10 border-t bg-surface/60">
      <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <BrandLogo size={30} />
              <span className="font-display text-lg font-extrabold tracking-tight">
                <span className="text-primary">Lanka</span>{' '}
                <span className="text-[#c9970d] dark:text-accent">Offers</span>
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-muted-foreground">{t('footer.about')}</p>
          </div>

          <nav aria-label={t('footer.discover')} className="flex flex-col gap-2.5 text-sm">
            <p className="font-display text-xs font-bold tracking-wider text-foreground uppercase">
              {t('footer.discover')}
            </p>
            <Link href="/explore" className="text-muted-foreground transition-colors hover:text-primary">
              {t('nav.explore')}
            </Link>
            <Link href="/merchants" className="text-muted-foreground transition-colors hover:text-primary">
              {t('nav.merchants')}
            </Link>
            <Link href="/nearby" className="text-muted-foreground transition-colors hover:text-primary">
              {t('nav.nearby')}
            </Link>
            <Link href="/saved" className="text-muted-foreground transition-colors hover:text-primary">
              {t('nav.saved')}
            </Link>
          </nav>

          <nav aria-label={t('footer.company')} className="flex flex-col gap-2.5 text-sm">
            <p className="font-display text-xs font-bold tracking-wider text-foreground uppercase">
              {t('footer.company')}
            </p>
            <Link href="/about" className="text-muted-foreground transition-colors hover:text-primary">
              {t('nav.about')}
            </Link>
            <Link href="/preferences" className="text-muted-foreground transition-colors hover:text-primary">
              {t('nav.preferences')}
            </Link>
            <Link href="/privacy" className="text-muted-foreground transition-colors hover:text-primary">
              {t('footer.privacy')}
            </Link>
          </nav>

          <div className="space-y-2 text-sm text-muted-foreground">
            <p className="font-display text-xs font-bold tracking-wider text-foreground uppercase">
              {t('offer.terms')}
            </p>
            <p className="leading-relaxed">{t('footer.disclaimer')}</p>
          </div>
        </div>
      </div>
    </footer>
  )
}
