'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

import { Button } from '@/components/ui/button'
import { useI18n } from '@/i18n'
import { BANKS } from '@/lib/banks'
import { getCardPreferences, setCardPreferences } from '@/services/storage'
import type { CardPreference } from '@/types'

const NETWORKS = ['Visa', 'Mastercard', 'Amex'] as const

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
    <div className="mx-auto max-w-lg space-y-8 px-4 py-10">
      <header className="space-y-2">
        <p className="text-sm text-muted-foreground">
          <Link href="/saved" className="hover:text-foreground">
            {t('nav.saved')}
          </Link>
          <span aria-hidden="true"> / </span>
          {t('preferences.title')}
        </p>
        <h1 className="text-3xl font-extrabold tracking-tight">{t('preferences.title')}</h1>
        <p className="text-muted-foreground">{t('preferences.subtitle')}</p>
        <p className="text-xs text-muted-foreground">{t('preferences.localOnly')}</p>
      </header>

      <section className="space-y-3">
        <label className="text-sm font-semibold" htmlFor="pref-bank">
          {t('preferences.bank')}
        </label>
        <select
          id="pref-bank"
          className="h-11 w-full rounded-xl border border-border/80 bg-card px-3 text-sm"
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
      </section>

      <section className="space-y-3">
        <p className="text-sm font-semibold">{t('preferences.cardType')}</p>
        <div className="flex flex-wrap gap-2">
          {(
            [
              { value: 'credit', label: t('preferences.credit') },
              { value: 'debit', label: t('preferences.debit') },
            ] as const
          ).map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() =>
                setPrefs((p) => ({
                  ...p,
                  cardType: p.cardType === opt.value ? '' : opt.value,
                }))
              }
              className={`rounded-full border px-3.5 py-2 text-sm font-semibold ${
                prefs.cardType === opt.value
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border/80 bg-card'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <label className="text-sm font-semibold" htmlFor="pref-network">
          {t('preferences.network')}
        </label>
        <select
          id="pref-network"
          className="h-11 w-full rounded-xl border border-border/80 bg-card px-3 text-sm"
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
      </section>

      <div className="flex flex-wrap gap-3">
        <Button type="button" onClick={save}>
          {t('preferences.save')}
        </Button>
        <Button type="button" variant="outline" onClick={clear}>
          {t('preferences.clear')}
        </Button>
      </div>
      {savedFlash ? (
        <p className="text-sm font-medium text-primary" role="status">
          {t('preferences.saved')}
        </p>
      ) : null}
    </div>
  )
}
