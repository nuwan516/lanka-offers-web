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

interface BankFilterListProps {
  value: string
  onChange: (bankCode: string) => void
}

/** Every bank by name and logo, one per line. */
export function BankFilterList({ value, onChange }: BankFilterListProps) {
  const { t } = useI18n()
  const banks = useBankOptions()

  return (
    <div role="listbox" aria-label={t('filters.bank')} className="-mx-1.5 flex flex-col">
      <Row
        selected={!value}
        onClick={() => onChange('')}
        label={t('filters.allBanks')}
        icon={<Landmark className="mx-0.5 size-4" aria-hidden="true" />}
      />
      {banks.map((bank) => (
        <Row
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

function Row({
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
        'flex min-h-9 cursor-pointer items-center gap-2.5 rounded-md px-1.5 py-1 text-left text-sm transition-colors duration-150',
        selected
          ? 'bg-primary-soft font-semibold text-primary'
          : 'text-foreground/85 hover:bg-surface hover:text-foreground'
      )}
    >
      {logoSrc && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logoSrc}
          alt=""
          className="size-5 shrink-0 rounded-sm bg-white object-contain"
          onError={() => setBroken(true)}
        />
      ) : (
        icon
      )}
      {label}
    </button>
  )
}
