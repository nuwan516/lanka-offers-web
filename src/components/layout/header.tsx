'use client'

import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { Heart, Menu, Search, X, Info } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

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
  const searchInputRef = useRef<HTMLInputElement>(null)

  // Elevation only once the page is scrolled: the bar sits flat at the very
  // top of the hero and gains a soft shadow + stronger border as it detaches.
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // "/" focuses search, the way large storefronts do. Ignored while typing in
  // another field so it never hijacks input.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return
      const target = e.target as HTMLElement | null
      const tag = target?.tagName
      if (
        target?.isContentEditable ||
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT'
      ) {
        return
      }
      e.preventDefault()
      searchInputRef.current?.focus()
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
      <div
        className={cn(
          'relative rounded-full transition-shadow duration-200',
          'focus-within:ring-2 focus-within:ring-ring/30 focus-within:shadow-[0_0_0_5px_color-mix(in_srgb,var(--ring)_12%,transparent)]'
        )}
      >
        <Search
          className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          ref={searchInputRef}
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('search.placeholder')}
          className="h-10 rounded-full border-transparent bg-surface pl-10 shadow-none dark:bg-secondary"
          aria-label={t('search.placeholder')}
          aria-keyshortcuts="/"
        />
        <kbd
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded border border-border/70 bg-muted px-1.5 py-0.5 font-mono text-[11px] leading-none text-muted-foreground md:block"
        >
          /
        </kbd>
      </div>
    </form>
  )

  return (
    <header
      className={cn(
        'glass-bar sticky top-0 z-40 border-b transition-[box-shadow,border-color] duration-200',
        scrolled
          ? 'border-border shadow-[0_8px_24px_-16px_rgb(0_0_0/0.35)]'
          : 'border-border/60'
      )}
    >
      {/* Thin brand gradient line across the very top of the page. */}
      <div aria-hidden="true" className="brand-accent-line absolute inset-x-0 top-0 h-[3px]" />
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
