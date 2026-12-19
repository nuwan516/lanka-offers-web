'use client'

import type { ReactNode } from 'react'
import { useMemo, useState } from 'react'
import { Landmark } from 'lucide-react'

import { BANKS, resolveBankLogoSrc, type BankInfo } from '@/lib/banks'
import { useReferenceData } from '@/hooks/use-reference-data'
import { cn } from '@/lib/utils'
import { useI18n } from '@/i18n'

export interface BankOption extends BankInfo {
  logoUrl: string | null
}

function banksFromApi(
  apiBanks: { code?: string; name: string; slug?: string; logo_url?: string | null; logoUrl?: string | null }[]
): BankOption[] {
  if (!apiBanks.length) return BANKS.map((b) => ({ ...b, logoUrl: null }))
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
  return mapped.length ? mapped : BANKS.map((b) => ({ ...b, logoUrl: null }))
}

/** Banks for filter controls. Prefers GET /api/banks; falls back to the static catalog. */
export function useBankOptions(): BankOption[] {
  const { banks } = useReferenceData()
  return useMemo(() => banksFromApi(banks), [banks])
}

interface BankFilterChipsProps {
  value: string
  onChange: (bankCode: string) => void
  className?: string
  /** Show an “All banks” chip (default true). */
  showAll?: boolean
}

/** Horizontal bank filter chips. */
export function BankFilterChips({ value, onChange, className, showAll = true }: BankFilterChipsProps) {
  const { t } = useI18n()
  const banks = useBankOptions()

  return (
    <div
      role="listbox"
      aria-label={t('filters.bank')}
      className={cn(
        'no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0',
        className
      )}
    >
      {showAll && (
        <Chip
          selected={!value}
          onClick={() => onChange('')}
          label={t('filters.allBanks')}
          icon={<Landmark className="size-4" aria-hidden="true" />}
        />
      )}
      {/* Full names: the chips wrap on desktop and stay clear to screen readers and new visitors. */}
      {banks.map((bank) => (
        <Chip
          key={bank.code}
          selected={value === bank.code}
          onClick={() => onChange(bank.code)}
          label={bank.name}
          logoSrc={resolveBankLogoSrc(bank.code, bank.logoUrl)}
        />
      ))}
    </div>
  )
}

function Chip({
  selected,
  onClick,
  label,
  icon,
  logoSrc,
}: {
  selected: boolean
  onClick: () => void
  label: string
  icon?: ReactNode
  logoSrc?: string | null
}) {
  const [broken, setBroken] = useState(false)

  return (
    <button
      type="button"
      role="option"
      aria-selected={selected}
      onClick={onClick}
      className={cn(
        'inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-sm font-semibold transition-all duration-200 active:translate-y-px',
        selected
          ? 'border-primary-fill bg-primary-fill text-primary-fill-foreground shadow-sm'
          : 'border-border/80 bg-card text-foreground/85 shadow-xs hover:-translate-y-0.5 hover:border-primary/40 hover:text-primary dark:bg-secondary'
      )}
    >
      {logoSrc && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logoSrc}
          alt=""
          className={cn(
            'size-5 rounded-[5px] object-contain p-0.5',
            selected ? 'bg-primary-fill-foreground/95' : 'bg-card'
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
