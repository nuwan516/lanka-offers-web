'use client'

import * as React from 'react'

import { createDealAlert } from '@/lib/notifications'
import {
  getSavedOfferIds,
  saveOfferId,
  removeSavedOfferId,
  isOfferSaved,
} from '@/services/storage'

export interface DealAlertMeta {
  title?: string
  merchantName?: string
}

interface UseSavedOffersState {
  savedIds: string[]
  isSaved: (id: string) => boolean
  toggleSave: (id: string, meta?: DealAlertMeta) => void
  /** Save offer and create a local deal alert (idempotent per offer). */
  setDealAlert: (id: string, meta?: DealAlertMeta) => void
  refresh: () => void
}

function alertCopy(meta?: DealAlertMeta): { title: string; message: string } {
  const merchant = meta?.merchantName?.trim()
  const offerTitle = meta?.title?.trim()
  if (merchant) {
    return {
      title: `Deal alert: ${merchant}`,
      message: offerTitle
        ? `We'll keep this deal handy — ${offerTitle}`
        : `You set a deal alert for ${merchant}. Open it anytime from Saved or this alert.`,
    }
  }
  return {
    title: 'Deal alert set',
    message: offerTitle
      ? `Saved for later — ${offerTitle}`
      : 'You set a deal alert. Open it anytime from Saved or this alert.',
  }
}

export function useSavedOffers(): UseSavedOffersState {
  const [savedIds, setSavedIds] = React.useState<string[]>([])

  React.useEffect(() => {
    setSavedIds(getSavedOfferIds())
  }, [])

  const refresh = React.useCallback(() => {
    setSavedIds(getSavedOfferIds())
  }, [])

  const isSaved = React.useCallback(
    (id: string) => savedIds.includes(id) || isOfferSaved(id),
    [savedIds]
  )

  const setDealAlert = React.useCallback((id: string, meta?: DealAlertMeta) => {
    if (!isOfferSaved(id)) {
      saveOfferId(id)
      setSavedIds(getSavedOfferIds())
    }
    const copy = alertCopy(meta)
    createDealAlert({
      offerId: id,
      title: copy.title,
      message: copy.message,
    })
  }, [])

  const toggleSave = React.useCallback((id: string, meta?: DealAlertMeta) => {
    if (isOfferSaved(id)) {
      removeSavedOfferId(id)
      setSavedIds(getSavedOfferIds())
      return
    }
    setDealAlert(id, meta)
  }, [setDealAlert])

  return { savedIds, isSaved, toggleSave, setDealAlert, refresh }
}
