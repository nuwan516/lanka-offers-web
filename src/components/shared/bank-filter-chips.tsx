'use client'

import type { ReactNode } from 'react'
import { useState } from 'react'
import { Landmark } from 'lucide-react'

import { BANKS, resolveBankLogoSrc, type BankInfo } from '@/lib/banks'
import { useReferenceData } from '@/hooks/use-reference-data'
import { cn } from '@/lib/utils'
import { useI18n } from '@/i18n'

interface BankFilterChipsProps {
  value: string
  onChange: (bankCode: string) => void
  className?: string
  /** Show an “All banks” chip (default true). */
  showAll?: boolean
}

function banksFromApi(
  apiBanks: { code?: string; name: string; slug?: string; logo_url?: string | null; logoUrl?: string | null }[]
): Array<BankInfo & { logoUrl?: string | null }> {
  if (!apiBanks.length) return [...BANKS]
  const mapped = apiBanks
    .map((b) => {
      const code = (b.code || b.slug || b.name).trim().toLowerCase()
      const fallback = BANKS.find((x) => x.code === code)
      return {
        code,
        name: b.name || fallback?.name || code,
        short: fallback?.short || b.name?.slice(0, 4).toUpperCase() || code.toUpperCase(),
        logoUrl: b.logo_url ?? b.logoUrl ?? null,
      }
    })
    .filter((b) => b.code)
  return mapped.length ? mapped : [...BANKS]
}

/**
 * Horizontal bank filter chips. Prefers GET /api/banks; falls back to static catalog.
 */
export function BankFilterChips({ value, onChange, className, showAll = true }: BankFilterChipsProps) {
  const { t } = useI18n()
  const { banks: apiBanks } = useReferenceData()
  const banks = banksFromApi(apiBanks)

  return (
    <div
      role="listbox"
      aria-label={t('filters.bank')}
      className={cn(
        '-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
        className
      )}
    >
      {showAll && (
        <Chip
          selected={!value}
          onClick={() => onChange('')}
          label={t('filters.allBanks')}
          icon={<Landmark className="size-3.5" aria-hidden="true" />}
        />
      )}
      {banks.map((bank) => (
        <Chip
          key={bank.code}
          selected={value === bank.code}
          onClick={() => onChange(bank.code)}
          label={bank.short}
          title={bank.name}
          logoSrc={resolveBankLogoSrc(bank.code, 'logoUrl' in bank ? bank.logoUrl : null)}
        />
      ))}
    </div>
  )
}

function Chip({
  selected,
  onClick,
  label,
  title,
  icon,
  logoSrc,
}: {
  selected: boolean
  onClick: () => void
  label: string
  title?: string
  icon?: ReactNode
  logoSrc?: string | null
}) {
  const [broken, setBroken] = useState(false)

  return (
    <button
      type="button"
      role="option"
      aria-selected={selected}
      title={title}
      onClick={onClick}
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold transition-all',
        selected
          ? 'border-primary bg-primary text-primary-foreground shadow-sm'
          : 'border-border/90 bg-card text-foreground/85 shadow-sm hover:-translate-y-0.5 hover:border-primary/40 hover:text-primary'
      )}
    >
      {logoSrc && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logoSrc}
          alt=""
          className={cn(
            'size-4 rounded-sm object-contain',
            selected ? 'bg-primary-foreground/15' : 'bg-card'
          )}
          onError={() => setBroken(true)}
        />
      ) : (
        icon
      )}
      {label}
    </button>
  )
}
