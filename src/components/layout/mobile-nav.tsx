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
    <nav className="fixed right-0 bottom-0 left-0 z-40 border-t border-border/70 bg-background/95 shadow-[0_-8px_24px_rgb(40_20_16/6%)] backdrop-blur-xl md:hidden supports-[backdrop-filter]:bg-background/90">
      <div className="grid grid-cols-4 pb-[env(safe-area-inset-bottom)]">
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
                'relative flex flex-col items-center gap-0.5 py-2 text-[10px] font-semibold transition-colors',
                isActive ? 'text-primary' : 'text-muted-foreground'
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'flex size-8 items-center justify-center rounded-full transition-all duration-200',
                  isActive ? 'bg-primary-soft' : 'bg-transparent'
                )}
              >
                <item.icon className={cn('size-5', isActive && 'stroke-[2.35]')} />
              </span>
              {item.label}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
