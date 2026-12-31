'use client'

import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { Heart, Menu, Search, X } from 'lucide-react'
import { useEffect, useState } from 'react'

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

  // "/" jumps to the search box on screen, unless the visitor is already typing.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return
      if ((e.target as HTMLElement).closest('input, textarea, select, [contenteditable="true"], [role="dialog"]')) return
      const box = [...document.querySelectorAll<HTMLInputElement>('input[type="search"]')].find(
        (el) => el.getClientRects().length > 0
      )
      if (!box) return
      e.preventDefault()
      box.focus()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  const navItems = [
    { href: '/explore', label: t('nav.explore') },
    { href: '/nearby', label: t('nav.nearby') },
    { href: '/merchants', label: t('nav.merchants') },
  ]
  const mobileItems = [
    ...navItems,
    { href: '/saved', label: t('nav.saved') },
    { href: '/about', label: t('nav.about') },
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
    <header className="sticky top-0 z-40 border-b border-border bg-background">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary-fill focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-fill-foreground"
      >
        {t('nav.skip')}
      </a>
      <div className="container-page flex h-16 items-center gap-3 sm:gap-4">
        <BrandWordmark label={t('app.name')} />

        <nav
          aria-label="Primary"
          className="ml-4 hidden items-center gap-6 lg:flex"
        >
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? 'page' : undefined}
              className={cn(
                'relative flex h-16 items-center text-sm font-semibold transition-colors',
                'after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:origin-left after:bg-primary-fill after:transition-transform after:duration-300 after:ease-out',
                isActive(item.href)
                  ? 'text-foreground after:scale-x-100'
                  : 'text-muted-foreground after:scale-x-0 hover:text-foreground hover:after:scale-x-100'
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* These pages open with their own search box. */}
        {pathname === '/' || pathname === '/explore' ? null : (
          <div className="mx-auto hidden w-full max-w-md flex-1 md:block">{searchForm}</div>
        )}

        <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
          <Button
            variant="ghost"
            size="sm"
            asChild
            className="hidden sm:inline-flex"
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
            className="rounded-md lg:hidden"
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
                    'flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-semibold transition-colors',
                    isActive(item.href)
                      ? 'bg-primary-fill text-primary-fill-foreground'
                      : 'text-foreground/80 hover:bg-primary-soft hover:text-primary'
                  )}
                >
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
