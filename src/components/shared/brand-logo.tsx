import { cn } from '@/lib/utils'

interface BrandLogoProps {
  className?: string
  size?: number
}

export function BrandLogo({ className, size = 28 }: BrandLogoProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- local SVG mark; no optimization needed
    <img
      src="/logo.svg"
      alt=""
      width={size}
      height={size}
      className={cn('shrink-0', className)}
      aria-hidden="true"
      decoding="async"
    />
  )
}
