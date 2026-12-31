import Link from 'next/link'

import { BrandLogo } from '@/components/shared/brand-logo'
import { cn } from '@/lib/utils'

/** Logo mark + two-colour wordmark, shared by the header and footer. */
export function BrandWordmark({
  href = '/',
  label,
  size = 34,
  className,
}: {
  href?: string
  label: string
  size?: number
  className?: string
}) {
  return (
    <Link
      href={href}
      className={cn('flex shrink-0 items-center gap-2.5', className)}
      aria-label={label}
    >
      <BrandLogo size={size} />
      <span className="leading-tight">
        <span className="block font-display text-lg font-bold tracking-tight">
          <span className="text-primary">Lanka</span>{' '}
          <span className="text-[#c9970d] dark:text-accent">Offers</span>
        </span>
      </span>
    </Link>
  )
}
