'use client'

import { useState } from 'react'

import { bankTone, getBankInfo, resolveBankLogoSrc } from '@/lib/banks'
import { cn } from '@/lib/utils'

interface BankBadgeProps {
  bankName: string
  /** Remote logo from `/api/banks` or offer join; Clearbit/empty fall back to bundled mark. */
  logoUrl?: string | null
  className?: string
  /** Icon-only (merchant card footer chips). */
  compact?: boolean
}

export function BankMonogram({
  bankName,
  className,
}: {
  bankName: string
  className?: string
}) {
  const info = getBankInfo(bankName)
  const name = info?.name ?? bankName
  const mark = info?.short ?? name.slice(0, 3).toUpperCase()
  return (
    <span
      aria-hidden="true"
      className={cn(
        'bank-tone inline-flex h-5 min-w-8 shrink-0 items-center justify-center rounded-full px-1.5 text-[10px] font-bold tracking-wide',
        `bank-tone-${bankTone(bankName)}`,
        className
      )}
    >
      {mark}
    </span>
  )
}

function BankLogoMark({
  bankName,
  logoUrl,
  className,
}: {
  bankName: string
  logoUrl?: string | null
  className?: string
}) {
  const src = resolveBankLogoSrc(bankName, logoUrl)
  const [broken, setBroken] = useState(false)

  if (!src || broken) {
    return <BankMonogram bankName={bankName} className={cn('h-6 min-w-9', className)} />
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      className={cn('size-6 shrink-0 rounded-md bg-card object-contain p-0.5', className)}
      onError={() => setBroken(true)}
    />
  )
}

export function BankBadge({ bankName, logoUrl, className, compact = false }: BankBadgeProps) {
  const info = getBankInfo(bankName)
  const name = info?.name ?? bankName

  return (
    <span
      className={cn(
        'inline-flex min-w-0 items-center gap-2 text-xs text-muted-foreground',
        className
      )}
    >
      <BankLogoMark bankName={bankName} logoUrl={logoUrl} />
      {compact ? null : <span className="truncate font-medium text-foreground/80">{name}</span>}
    </span>
  )
}
