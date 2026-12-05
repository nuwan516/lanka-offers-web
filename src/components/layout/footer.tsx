'use client'

import Link from 'next/link'
import { useI18n } from '@/i18n'

export function Footer() {
  const { t } = useI18n()

  return (
    <footer className="mt-8 border-t bg-surface/60">
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-2">
            <p className="font-display text-lg font-extrabold tracking-tight">
              <span className="text-primary">Lanka</span>{' '}
              <span className="text-[#c9970d] dark:text-accent">Offers</span>
            </p>
            <p className="text-sm text-muted-foreground">{t('footer.about')}</p>
          </div>

          <nav className="flex flex-col gap-2 text-sm">
            <Link href="/explore" className="text-muted-foreground transition-colors hover:text-foreground">
              {t('nav.explore')}
            </Link>
            <Link href="/merchants" className="text-muted-foreground hover:text-foreground">
              {t('nav.merchants')}
            </Link>
            <Link href="/nearby" className="text-muted-foreground hover:text-foreground">
              {t('nav.nearby')}
            </Link>
            <Link href="/saved" className="text-muted-foreground hover:text-foreground">
              {t('nav.saved')}
            </Link>
            <Link href="/preferences" className="text-muted-foreground hover:text-foreground">
              {t('nav.preferences')}
            </Link>
            <Link href="/privacy" className="text-muted-foreground hover:text-foreground">
              {t('footer.privacy')}
            </Link>
          </nav>

          <div className="text-sm text-muted-foreground">
            <p>{t('footer.disclaimer')}</p>
          </div>
        </div>
      </div>
    </footer>
  )
}
