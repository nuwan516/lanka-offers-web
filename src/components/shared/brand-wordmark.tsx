import Link from 'next/link'

import { BrandLogo } from '@/components/shared/brand-logo'
import { cn } from '@/lib/utils'

/** Logo mark + two-colour wordmark, shared by the header and footer. */
export function BrandWordmark({
  href = '/',
  label,
  tagline,
  size = 34,
  className,
}: {
  href?: string
  label: string
  tagline?: string
  size?: number
  className?: string
}) {
  return (
    <Link
      href={href}
      className={cn('group flex shrink-0 items-center gap-2.5', className)}
      aria-label={label}
    >
      <BrandLogo size={size} className="transition-transform duration-300 group-hover:rotate-[-6deg] group-hover:scale-105" />
      <span className="leading-tight">
        <span className="block font-display text-lg font-extrabold tracking-tight">
          <span className="text-primary">Lanka</span>{' '}
          <span className="text-[#c9970d] dark:text-accent">Offers</span>
        </span>
        {tagline ? (
          <span className="hidden text-[10px] font-medium tracking-wide text-muted-foreground uppercase sm:block">
            {tagline}
          </span>
        ) : null}
      </span>
    </Link>
  )
}
