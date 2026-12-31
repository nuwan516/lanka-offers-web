'use client'

import { useEffect, useState } from 'react'

import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/shared/page-header'
import { useI18n } from '@/i18n'
import { BANKS } from '@/lib/banks'
import { getCardPreferences, setCardPreferences } from '@/services/storage'
import { cn } from '@/lib/utils'
import type { CardPreference } from '@/types'

const NETWORKS = ['Visa', 'Mastercard', 'Amex'] as const
const selectClass =
  'h-11 w-full rounded-md border border-input/80 bg-card px-4 text-sm text-foreground outline-none transition-[box-shadow,border-color] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/25 dark:bg-popover'

export function PreferencesPage() {
  const { t } = useI18n()
  const [prefs, setPrefs] = useState<CardPreference>({})
  const [savedFlash, setSavedFlash] = useState(false)

  useEffect(() => {
    setPrefs(getCardPreferences())
  }, [])

  const save = () => {
    setCardPreferences(prefs)
    setSavedFlash(true)
    window.setTimeout(() => setSavedFlash(false), 2000)
  }

  const clear = () => {
    const empty = {}
    setPrefs(empty)
    setCardPreferences(empty)
  }

  return (
    <div className="container-page space-y-6 py-6 lg:py-8">
      <div className="mx-auto max-w-2xl space-y-6">
        <PageHeader
          title={t('preferences.title')}
          subtitle={
            <>
              <p>{t('preferences.subtitle')}</p>
              <p className="mt-1 text-xs">{t('preferences.localOnly')}</p>
            </>
          }
        />

        <section className="space-y-6 rounded-xl border border-border bg-card p-5 shadow-card sm:p-7">
          <div className="space-y-2">
            <label className="text-sm font-semibold" htmlFor="pref-bank">
              {t('preferences.bank')}
            </label>
            <select
              id="pref-bank"
              className={selectClass}
              value={prefs.bank ?? ''}
              onChange={(e) => setPrefs((p) => ({ ...p, bank: e.target.value || undefined }))}
            >
              <option value="">{t('preferences.selectBank')}</option>
              {BANKS.map((bank) => (
                <option key={bank.code} value={bank.code}>
                  {bank.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold">{t('preferences.cardType')}</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label={t('preferences.cardType')}>
              {(
                [
                  { value: 'credit', label: t('preferences.credit') },
                  { value: 'debit', label: t('preferences.debit') },
                ] as const
              ).map((opt) => {
                const active = prefs.cardType === opt.value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setPrefs((p) => ({
                        ...p,
                        cardType: p.cardType === opt.value ? '' : opt.value,
                      }))
                    }
                    className={cn(
                      'h-10 rounded-md border px-4 text-sm font-semibold transition-colors',
                      active
                        ? 'border-primary-fill bg-primary-fill text-primary-fill-foreground'
                        : 'border-border/80 bg-card text-foreground hover:border-primary/40 hover:text-primary dark:bg-popover'
                    )}
                  >
                    {opt.label}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold" htmlFor="pref-network">
              {t('preferences.network')}
            </label>
            <select
              id="pref-network"
              className={selectClass}
              value={prefs.network ?? ''}
              onChange={(e) => setPrefs((p) => ({ ...p, network: e.target.value || undefined }))}
            >
              <option value="">{t('preferences.selectNetwork')}</option>
              {NETWORKS.map((network) => (
                <option key={network} value={network}>
                  {network}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-border/60 pt-5">
            <Button type="button" onClick={save}>
              {t('preferences.save')}
            </Button>
            <Button type="button" variant="outline" onClick={clear}>
              {t('preferences.clear')}
            </Button>
            {savedFlash ? (
              <p className="text-sm font-semibold text-success" role="status">
                {t('preferences.saved')}
              </p>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  )
}
