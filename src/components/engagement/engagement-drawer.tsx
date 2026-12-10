'use client'

import { useEffect, useMemo, useState } from 'react'
import { ChevronUp, Gift, MessageSquareHeart, X } from 'lucide-react'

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
import { fetchSubmitOfferPrompt, submitFeedback } from '@/services/api/engagement'
import { isSubmitPromptInCooldown, setSubmitPromptDismissedAt } from '@/services/storage'
import type { FeedbackQuestion, PublicSubmitOfferPrompt } from '@/types'
import { cn } from '@/lib/utils'

/**
 * Floating feedback bar + sheet with in-app questions (not Play Store).
 */
export function EngagementDrawer() {
  const { t, lang } = useI18n()
  const [prompt, setPrompt] = useState<PublicSubmitOfferPrompt | null>(null)
  const [open, setOpen] = useState(false)
  const [barVisible, setBarVisible] = useState(false)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const questions = useMemo<FeedbackQuestion[]>(
    () => prompt?.questions ?? [],
    [prompt]
  )

  useEffect(() => {
    const controller = new AbortController()
    let revealTimer: number | undefined
    fetchSubmitOfferPrompt(controller.signal).then((data) => {
      if (controller.signal.aborted) return
      if (!data.show) return
      if (isSubmitPromptInCooldown(data.cooldownDays)) return
      setPrompt(data)
      // Wait briefly so visitors browse offers before seeing the floating feedback bar
      revealTimer = window.setTimeout(() => {
        if (!controller.signal.aborted) setBarVisible(true)
      }, 8000)
    })
    return () => {
      controller.abort()
      if (revealTimer !== undefined) window.clearTimeout(revealTimer)
    }
  }, [])

  const dismiss = () => {
    setSubmitPromptDismissedAt()
    setOpen(false)
    setBarVisible(false)
  }

  const requiredOk = questions
    .filter((q) => q.required)
    .every((q) => (answers[q.id] || '').trim().length > 0)

  const onSubmit = async () => {
    if (!requiredOk || submitting) return
    setSubmitting(true)
    setError(null)
    try {
      await submitFeedback({ answers, source: 'web', locale: lang })
      setDone(true)
      setSubmitPromptDismissedAt()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('engagement.feedback.error'))
    } finally {
      setSubmitting(false)
    }
  }

  if (!prompt || !barVisible) return null

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-40 px-3 md:bottom-4">
        <div className="pointer-events-auto mx-auto flex max-w-4xl items-center gap-3 rounded-2xl bg-primary-strong px-3 py-3 text-primary-foreground shadow-[0_10px_30px_rgb(185_28_28/35%)] sm:gap-4 sm:px-5">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-sm">
            <MessageSquareHeart className="size-5" aria-hidden="true" />
          </span>
          <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setOpen(true)}>
            <p className="truncate text-sm font-semibold">{prompt.title || t('engagement.feedback.title')}</p>
            <p className="truncate text-xs text-white/80">
              {prompt.body || t('engagement.feedback.hint')}
            </p>
          </button>
          <Button
            size="sm"
            className="hidden shrink-0 rounded-full bg-accent font-bold text-accent-foreground hover:bg-accent/90 sm:inline-flex"
            onClick={() => setOpen(true)}
          >
            {prompt.ctaText || t('engagement.feedback.cta')}
          </Button>
          <button
            type="button"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-accent hover:bg-white/10 sm:hidden"
            onClick={() => setOpen(true)}
            aria-label={prompt.ctaText || t('engagement.feedback.cta')}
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
          className="mx-auto max-h-[88vh] max-w-lg overflow-y-auto rounded-t-2xl border-primary/10 pb-[env(safe-area-inset-bottom)]"
        >
          <SheetHeader>
            <div className="mb-1 inline-flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <Gift className="size-6" aria-hidden="true" />
            </div>
            <SheetTitle className="text-xl">{prompt.title || t('engagement.feedback.title')}</SheetTitle>
            {prompt.body ? (
              <SheetDescription className="text-base leading-6">{prompt.body}</SheetDescription>
            ) : null}
          </SheetHeader>

          {done ? (
            <div className="space-y-4 px-1 py-4 text-center">
              <p className="text-base font-semibold text-foreground">{t('engagement.feedback.thanks')}</p>
              <p className="text-sm text-muted-foreground">{t('engagement.feedback.thanksHint')}</p>
              <Button className="w-full rounded-full" onClick={dismiss}>
                {t('common.close')}
              </Button>
            </div>
          ) : (
            <div className="space-y-5 px-1 py-2">
              {questions.map((q) => (
                <fieldset key={q.id} className="space-y-2">
                  <legend className="text-sm font-semibold text-foreground">
                    {q.prompt}
                    {q.required ? <span className="text-primary"> *</span> : null}
                  </legend>
                  {q.type === 'single' ? (
                    <div className="flex flex-col gap-2">
                      {(q.options ?? []).map((opt) => {
                        const selected = answers[q.id] === opt.id
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setAnswers((a) => ({ ...a, [q.id]: opt.id }))}
                            className={cn(
                              'rounded-xl border px-3 py-2.5 text-left text-sm transition-colors',
                              selected
                                ? 'border-primary bg-primary-soft font-semibold text-primary'
                                : 'border-border/80 bg-card hover:border-primary/40'
                            )}
                          >
                            {opt.label}
                          </button>
                        )
                      })}
                    </div>
                  ) : (
                    <textarea
                      value={answers[q.id] ?? ''}
                      maxLength={q.maxLength ?? 500}
                      rows={3}
                      onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
                      className="w-full rounded-xl border border-border/80 bg-background px-3 py-2 text-sm"
                      placeholder={t('engagement.feedback.commentPlaceholder')}
                    />
                  )}
                </fieldset>
              ))}
              {error ? <p className="text-sm text-destructive">{error}</p> : null}
              <SheetFooter className="gap-2 sm:flex-col">
                <Button
                  className="w-full rounded-full bg-accent font-bold text-accent-foreground hover:bg-accent/90"
                  disabled={!requiredOk || submitting}
                  onClick={() => void onSubmit()}
                >
                  {submitting ? t('common.loading') : prompt.ctaText || t('engagement.feedback.cta')}
                </Button>
                <Button variant="ghost" className="w-full" onClick={dismiss}>
                  {t('common.close')}
                </Button>
              </SheetFooter>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </>
  )
}
