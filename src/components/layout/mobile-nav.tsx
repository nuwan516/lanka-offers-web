'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, Compass, MapPin, Heart } from 'lucide-react'

import { cn } from '@/lib/utils'
import { useI18n } from '@/i18n'

export function MobileNav() {
  const { t } = useI18n()
  const pathname = usePathname()

  const items = [
    { href: '/', label: t('nav.home'), icon: Home },
    { href: '/explore', label: t('nav.explore'), icon: Compass },
    { href: '/nearby', label: t('nav.nearby'), icon: MapPin },
    { href: '/saved', label: t('nav.saved'), icon: Heart },
  ]

  return (
    // `nav.fixed` is also used by the e2e suite to find the bottom navigation.
    <nav className="fixed inset-x-0 bottom-0 z-40 pb-[env(safe-area-inset-bottom)] md:hidden">
      <div className="container-page pb-2">
        <div className="glass-bar grid grid-cols-4 gap-1 rounded-full border border-border/70 p-1.5 shadow-elevated">
          {items.map((item) => {
            const currentPath = pathname || ''
            const isActive =
              item.href === '/'
                ? currentPath === '/'
                : currentPath === item.href || currentPath.startsWith(`${item.href}/`)
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'flex min-w-0 flex-col items-center gap-1 rounded-full px-1 py-1.5 text-[10px] font-semibold transition-colors',
                  isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <span
                  className={cn(
                    'flex size-9 items-center justify-center rounded-full transition-all duration-200',
                    isActive ? 'bg-primary-fill text-primary-fill-foreground shadow-sm' : 'bg-transparent'
                  )}
                >
                  <item.icon className={cn('size-5', isActive && 'stroke-[2.35]')} aria-hidden="true" />
                </span>
                <span className="max-w-full truncate">{item.label}</span>
              </Link>
            )
          })}
        </div>
      </div>
    </nav>
  )
}
