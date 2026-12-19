'use client'

import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { Heart, Menu, Search, X, Info } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { BrandWordmark } from '@/components/shared/brand-wordmark'
import { LanguageSelector } from '@/components/shared/language-selector'
import { ModeToggle } from '@/components/mode-toggle'
import { NotificationCenter } from '@/components/engagement/notification-center'
import { useI18n } from '@/i18n'
import { cn } from '@/lib/utils'

export function Header() {
  const { t } = useI18n()
  const router = useRouter()
  const pathname = usePathname() || ''
  const [search, setSearch] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)

  const navItems = [
    { href: '/explore', label: t('nav.explore') },
    { href: '/nearby', label: t('nav.nearby') },
    { href: '/merchants', label: t('nav.merchants') },
  ]
  const mobileItems = [
    ...navItems,
    { href: '/saved', label: t('nav.saved'), icon: Heart },
    { href: '/about', label: t('nav.about'), icon: Info },
  ]

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`)

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const q = search.trim()
    if (!q) return
    router.push(`/explore?search=${encodeURIComponent(q)}`)
    setMenuOpen(false)
  }

  const searchForm = (
    <form onSubmit={handleSearch} role="search" className="w-full">
      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('search.placeholder')}
          className="h-10 border-transparent bg-surface pl-10 shadow-none dark:bg-secondary"
          aria-label={t('search.placeholder')}
        />
      </div>
    </form>
  )

  return (
    <header className="glass-bar sticky top-0 z-40 border-b border-border/60">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-primary-fill focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-fill-foreground"
      >
        {t('nav.skip')}
      </a>
      <div className="container-page flex h-16 items-center gap-3 sm:gap-4">
        <BrandWordmark label={t('app.name')} tagline={t('app.tagline')} />

        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 rounded-full border border-border/70 bg-card/70 p-1 lg:flex"
        >
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? 'page' : undefined}
              className={cn(
                'rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors',
                isActive(item.href)
                  ? 'bg-primary-fill text-primary-fill-foreground shadow-sm'
                  : 'text-foreground/75 hover:bg-primary-soft hover:text-primary'
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="mx-auto hidden w-full max-w-md flex-1 md:block">{searchForm}</div>

        <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
          <Button
            variant="ghost"
            size="sm"
            asChild
            className="hidden rounded-full text-primary hover:bg-primary-soft hover:text-primary sm:inline-flex"
          >
            <Link href="/saved">
              <Heart className="size-4" aria-hidden="true" />
              {t('nav.saved')}
            </Link>
          </Button>
          <NotificationCenter />
          <LanguageSelector />
          <ModeToggle />
          {/* Shown below lg: the primary nav only appears from lg, so tablets need this menu too. */}
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full lg:hidden"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            aria-label={t('nav.menu')}
          >
            {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </Button>
        </div>
      </div>

      {menuOpen && (
        <div id="site-menu" className="border-t border-border/60">
          <div className="container-page space-y-3 py-4">
            {searchForm}
            <nav className="flex flex-col gap-1" aria-label="Mobile">
              {mobileItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  aria-current={isActive(item.href) ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold transition-colors',
                    isActive(item.href)
                      ? 'bg-primary-fill text-primary-fill-foreground'
                      : 'text-foreground/80 hover:bg-primary-soft hover:text-primary'
                  )}
                >
                  {'icon' in item && item.icon ? (
                    <item.icon className="size-4" aria-hidden="true" />
                  ) : (
                    <span
                      aria-hidden="true"
                      className={cn('size-1.5 rounded-full', isActive(item.href) ? 'bg-accent' : 'bg-primary/50')}
                    />
                  )}
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      )}
    </header>
  )
}
