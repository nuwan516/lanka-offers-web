'use client'

import { useEffect, useState } from 'react'
import { ChevronUp, ExternalLink, Gift, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { useI18n } from '@/i18n'
import { fetchSubmitOfferPrompt } from '@/services/api/engagement'
import { isSubmitPromptInCooldown, setSubmitPromptDismissedAt } from '@/services/storage'
import type { PublicSubmitOfferPrompt } from '@/types'

/**
 * Festive red bottom bar + sheet for traction-gated announcements.
 * Dismissal cooldown is stored in localStorage only — no accounts.
 */
export function EngagementDrawer() {
  const { t } = useI18n()
  const [prompt, setPrompt] = useState<PublicSubmitOfferPrompt | null>(null)
  const [open, setOpen] = useState(false)
  const [barVisible, setBarVisible] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    fetchSubmitOfferPrompt(controller.signal).then((data) => {
      if (controller.signal.aborted) return
      if (!data.show) return
      if (isSubmitPromptInCooldown(data.cooldownDays)) return
      setPrompt(data)
      setBarVisible(true)
    })
    return () => controller.abort()
  }, [])

  const dismiss = () => {
    setSubmitPromptDismissedAt()
    setOpen(false)
    setBarVisible(false)
  }

  if (!prompt || !barVisible) return null

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-40 px-3 md:bottom-4">
        <div className="pointer-events-auto mx-auto flex max-w-4xl items-center gap-3 rounded-2xl bg-primary-strong px-3 py-3 text-primary-foreground shadow-[0_10px_30px_rgb(185_28_28/35%)] sm:gap-4 sm:px-5">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-sm">
            <Gift className="size-5" aria-hidden="true" />
          </span>
          <button
            type="button"
            className="min-w-0 flex-1 text-left"
            onClick={() => setOpen(true)}
          >
            <p className="truncate text-sm font-semibold">{prompt.title || t('engagement.submit.title')}</p>
            <p className="truncate text-xs text-white/80">
              {prompt.body || t('engagement.submit.hint')}
            </p>
          </button>
          <Button
            size="sm"
            className="hidden shrink-0 rounded-full bg-accent font-bold text-accent-foreground hover:bg-accent/90 sm:inline-flex"
            onClick={() => setOpen(true)}
          >
            {prompt.ctaText || t('engagement.submit.cta')}
          </Button>
          <button
            type="button"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-accent hover:bg-white/10 sm:hidden"
            onClick={() => setOpen(true)}
            aria-label={prompt.ctaText || t('engagement.submit.cta')}
          >
            <ChevronUp className="size-5" />
          </button>
          <button
            type="button"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
            onClick={dismiss}
            aria-label={t('common.close')}
          >
            <X className="size-4" />
          </button>
        </div>
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="bottom"
          className="mx-auto max-w-lg rounded-t-2xl border-primary/10 pb-[env(safe-area-inset-bottom)]"
        >
          <SheetHeader>
            <div className="mb-1 inline-flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <Gift className="size-6" aria-hidden="true" />
            </div>
            <SheetTitle className="text-xl">{prompt.title || t('engagement.submit.title')}</SheetTitle>
            {prompt.body && (
              <SheetDescription className="text-base leading-6">{prompt.body}</SheetDescription>
            )}
          </SheetHeader>
          <SheetFooter className="gap-2 sm:flex-col">
            {prompt.ctaUrl && (
              <Button
                asChild
                className="w-full rounded-full bg-accent font-bold text-accent-foreground hover:bg-accent/90"
              >
                <a href={prompt.ctaUrl} target="_blank" rel="noopener noreferrer" onClick={dismiss}>
                  {prompt.ctaText || t('engagement.submit.cta')}
                  <ExternalLink className="size-4" aria-hidden="true" />
                </a>
              </Button>
            )}
            <Button variant="ghost" className="w-full" onClick={dismiss}>
              {t('common.close')}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </>
  )
}
