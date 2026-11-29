'use client'

import type { ReactNode } from 'react'
import { Landmark } from 'lucide-react'

import { BANKS } from '@/lib/banks'
import { cn } from '@/lib/utils'
import { useI18n } from '@/i18n'

interface BankFilterChipsProps {
  value: string
  onChange: (bankCode: string) => void
  className?: string
  /** Show an “All banks” chip (default true). */
  showAll?: boolean
}

/**
 * Horizontal bank filter chips. Selected state uses solid primary red.
 */
export function BankFilterChips({ value, onChange, className, showAll = true }: BankFilterChipsProps) {
  const { t } = useI18n()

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
      {BANKS.map((bank) => (
        <Chip
          key={bank.code}
          selected={value === bank.code}
          onClick={() => onChange(bank.code)}
          label={bank.short}
          title={bank.name}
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
}: {
  selected: boolean
  onClick: () => void
  label: string
  title?: string
  icon?: ReactNode
}) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={selected}
      title={title}
      onClick={onClick}
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors',
        selected
          ? 'border-primary bg-primary text-primary-foreground shadow-sm'
          : 'border-border/80 bg-card text-foreground/80 shadow-sm hover:border-primary/40 hover:text-primary'
      )}
    >
      {icon}
      {label}
    </button>
  )
}
