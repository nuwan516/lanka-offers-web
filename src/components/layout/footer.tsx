'use client'

import Link from 'next/link'
import { ChevronRight } from 'lucide-react'

import { BrandWordmark } from '@/components/shared/brand-wordmark'
import { BankMonogram } from '@/components/shared/bank-badge'
import { BANKS } from '@/lib/banks'
import { useI18n } from '@/i18n'

export function Footer() {
  const { t } = useI18n()
  const year = new Date().getFullYear()

  const discover = [
    { href: '/explore', label: t('nav.explore') },
    { href: '/nearby', label: t('nav.nearby') },
    { href: '/merchants', label: t('nav.merchants') },
    { href: '/saved', label: t('nav.saved') },
  ]
  const company = [
    { href: '/about', label: t('nav.about') },
    { href: '/privacy', label: t('footer.privacy') },
    { href: '/preferences', label: t('nav.preferences') },
  ]

  const linkClass =
    'group/link inline-flex items-center gap-0.5 text-sm text-muted-foreground transition-colors hover:text-foreground'

  return (
    <footer className="footer-shell mt-20">
      {/*
        The footer is permanently dark, so its content sits inside a `dark`
        wrapper: the subtree reuses the site's warm night palette (wordmark,
        links, bank monograms) instead of hand-rolled colour overrides.
      */}
      <div className="dark">
        <div className="container-page pt-14 pb-8">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.4fr]">
            <div className="space-y-4">
              <BrandWordmark label={t('app.name')} size={38} />
              <p className="max-w-sm text-sm leading-relaxed text-pretty text-muted-foreground">
                {t('footer.about')}
              </p>
              {/* Trust strip: the ten banks whose offers are tracked, as quiet
                  monogram chips. Decorative — the directory already lists them. */}
              <div aria-hidden="true" className="flex max-w-sm flex-wrap gap-1.5 pt-1">
                {BANKS.map((bank) => (
                  <BankMonogram key={bank.code} bankName={bank.code} className="h-6 min-w-9 opacity-80" />
                ))}
              </div>
            </div>

            <nav className="space-y-3" aria-label={t('footer.discover')}>
              <h2 className="text-xs font-bold tracking-[0.14em] text-foreground uppercase">{t('footer.discover')}</h2>
              <ul className="space-y-2.5">
                {discover.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className={linkClass}>
                      {item.label}
                      <ChevronRight
                        className="size-3.5 -translate-x-1 text-primary opacity-0 transition-all duration-200 group-hover/link:translate-x-0 group-hover/link:opacity-100"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <nav className="space-y-3" aria-label={t('footer.company')}>
              <h2 className="text-xs font-bold tracking-[0.14em] text-foreground uppercase">{t('footer.company')}</h2>
              <ul className="space-y-2.5">
                {company.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className={linkClass}>
                      {item.label}
                      <ChevronRight
                        className="size-3.5 -translate-x-1 text-primary opacity-0 transition-all duration-200 group-hover/link:translate-x-0 group-hover/link:opacity-100"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="space-y-3">
              <h2 className="text-xs font-bold tracking-[0.14em] text-foreground uppercase">
                {t('offer.terms')}
              </h2>
              <p className="text-sm leading-relaxed text-pretty text-muted-foreground">{t('footer.disclaimer')}</p>
            </div>
          </div>

          {/*
            Giant outlined wordmark — the Themu-style closing statement. Fades
            out towards the bottom edge so it reads as texture, not a heading.
            Clipped by its own wrapper so no language can ever force a
            horizontal scrollbar on narrow screens.
          */}
          <div aria-hidden="true" className="mt-14 mb-2 overflow-hidden">
            <p className="font-display text-outline-soft text-center text-[11vw] leading-[0.9] font-black tracking-tight whitespace-nowrap uppercase select-none [mask-image:linear-gradient(to_bottom,black_30%,transparent_96%)] lg:text-[9.5rem]">
              {t('app.name')}
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <p>{t('footer.copyright', { year })}</p>
            <p className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="inline-block h-2 w-2 rounded-full bg-accent" />
              {t('home.hero.ctaHint')}
            </p>
          </div>
        </div>
      </div>
    </footer>
  )
}
