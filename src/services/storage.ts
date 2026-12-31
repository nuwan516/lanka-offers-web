import type { CardPreference } from '@/types'

const SAVED_OFFERS_KEY = 'lanka_offers_saved'
const LANGUAGE_KEY = 'lanka_offers_lang'
const CARD_PREFS_KEY = 'lanka_offers_card_prefs'
const PLACE_KEY = 'lanka_offers_place'
const SUBMIT_PROMPT_DISMISS_KEY = 'lanka_offers_submit_prompt_dismissed_at'

const isBrowser = typeof window !== 'undefined'

export function getSavedOfferIds(): string[] {
  if (!isBrowser) return []
  try {
    const raw = localStorage.getItem(SAVED_OFFERS_KEY)
    return raw ? (JSON.parse(raw) as string[]) : []
  } catch {
    return []
  }
}

export function saveOfferId(id: string): void {
  if (!isBrowser) return
  const ids = getSavedOfferIds()
  if (!ids.includes(id)) {
    localStorage.setItem(SAVED_OFFERS_KEY, JSON.stringify([...ids, id]))
  }
}

export function removeSavedOfferId(id: string): void {
  if (!isBrowser) return
  const ids = getSavedOfferIds().filter((i) => i !== id)
  localStorage.setItem(SAVED_OFFERS_KEY, JSON.stringify(ids))
}

export function isOfferSaved(id: string): boolean {
  if (!isBrowser) return false
  return getSavedOfferIds().includes(id)
}

export function getLanguage(): string {
  if (!isBrowser) return 'en'
  try {
    return localStorage.getItem(LANGUAGE_KEY) || 'en'
  } catch {
    return 'en'
  }
}

export function setLanguage(lang: string): void {
  if (!isBrowser) return
  try {
    localStorage.setItem(LANGUAGE_KEY, lang)
  } catch {}
}

export function getCardPreferences(): CardPreference {
  if (!isBrowser) return {}
  try {
    const raw = localStorage.getItem(CARD_PREFS_KEY)
    return raw ? (JSON.parse(raw) as CardPreference) : {}
  } catch {
    return {}
  }
}

export function setCardPreferences(prefs: CardPreference): void {
  if (!isBrowser) return
  try {
    localStorage.setItem(CARD_PREFS_KEY, JSON.stringify(prefs))
  } catch {}
}

/** A town slug or 'gps' — never coordinates. */
export function getSavedPlace(): string | null {
  if (!isBrowser) return null
  try {
    return localStorage.getItem(PLACE_KEY)
  } catch {
    return null
  }
}

export function setSavedPlace(place: string): void {
  if (!isBrowser) return
  try {
    localStorage.setItem(PLACE_KEY, place)
  } catch {}
}

/** Privacy-first dismiss cooldown for the submit-offer sheet (local only). */
export function getSubmitPromptDismissedAt(): number | null {
  if (!isBrowser) return null
  try {
    const raw = localStorage.getItem(SUBMIT_PROMPT_DISMISS_KEY)
    if (!raw) return null
    const n = Number(raw)
    return Number.isFinite(n) ? n : null
  } catch {
    return null
  }
}

export function setSubmitPromptDismissedAt(at = Date.now()): void {
  if (!isBrowser) return
  try {
    localStorage.setItem(SUBMIT_PROMPT_DISMISS_KEY, String(at))
  } catch {}
}

export function isSubmitPromptInCooldown(cooldownDays: number | null | undefined): boolean {
  if (!cooldownDays || cooldownDays <= 0) return false
  const dismissedAt = getSubmitPromptDismissedAt()
  if (!dismissedAt) return false
  const ms = cooldownDays * 86_400_000
  return Date.now() - dismissedAt < ms
}
