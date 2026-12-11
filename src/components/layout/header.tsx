'use client'

import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { Heart, Menu, Search, X } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { BrandLogo } from '@/components/shared/brand-logo'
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
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('search.placeholder')}
          className="h-10 rounded-full border-border/80 bg-card pl-10 shadow-sm"
          aria-label={t('search.placeholder')}
        />
      </div>
    </form>
  )

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur-xl supports-[backdrop-filter]:bg-background/80">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
      >
        {t('nav.skip')}
      </a>
      <div className="mx-auto flex h-[4.25rem] max-w-[1440px] items-center gap-3 px-4 sm:gap-4 sm:px-6 lg:px-8">
        <Link href="/" className="group flex shrink-0 items-center gap-2.5" aria-label={t('app.name')}>
          <BrandLogo size={34} className="transition-transform group-hover:scale-105" />
          <span className="leading-tight">
            <span className="block font-display text-lg font-extrabold tracking-tight">
              <span className="text-primary">Lanka</span>{' '}
              <span className="text-[#c9970d] dark:text-accent">Offers</span>
            </span>
            <span className="hidden text-[10px] font-medium tracking-wide text-muted-foreground uppercase sm:block">
              {t('app.tagline')}
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? 'page' : undefined}
              className={cn(
                'relative rounded-full px-3.5 py-2 text-sm font-semibold transition-colors',
                isActive(item.href)
                  ? 'text-primary'
                  : 'text-foreground/75 hover:bg-primary-soft hover:text-primary'
              )}
            >
              {item.label}
              {isActive(item.href) ? (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-primary"
                />
              ) : null}
            </Link>
          ))}
        </nav>

        <div className="mx-auto hidden w-full max-w-md flex-1 md:block">{searchForm}</div>

        <div className="ml-auto flex items-center gap-1">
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
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-label={t('nav.menu')}
          >
            {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </Button>
        </div>
      </div>

      {menuOpen && (
        <div className="border-t border-border/70 md:hidden">
          <div className="mx-auto max-w-[1440px] space-y-3 px-4 py-3 sm:px-6">
            {searchForm}
            <nav className="flex flex-col gap-1" aria-label="Mobile">
              {[...navItems, { href: '/saved', label: t('nav.saved') }].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  aria-current={isActive(item.href) ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold',
                    isActive(item.href) ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'
                  )}
                >
                  {item.href === '/saved' && <Heart className="size-4" aria-hidden="true" />}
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
