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
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] md:hidden">
      <div className="grid h-14 grid-cols-4">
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
                'relative flex min-w-0 flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-semibold transition-colors',
                'after:absolute after:inset-x-6 after:-top-px after:h-[3px] after:bg-primary-fill after:transition-transform after:duration-300 after:ease-out',
                isActive ? 'text-primary after:scale-x-100' : 'text-muted-foreground after:scale-x-0'
              )}
            >
              <item.icon className="size-5" aria-hidden="true" />
              <span className="max-w-full truncate">{item.label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
