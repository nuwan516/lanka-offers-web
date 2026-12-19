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
    fetchSubmitOfferPrompt(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return
        if (!data.show) return
        if (isSubmitPromptInCooldown(data.cooldownDays)) return
        setPrompt(data)
        // Wait briefly so visitors browse offers before seeing the floating feedback bar
        revealTimer = window.setTimeout(() => {
          if (!controller.signal.aborted) setBarVisible(true)
        }, 8000)
      })
      .catch(() => {
        /* cancelled on unmount, or the request failed: no prompt */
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
      {/* Full-width bar above the phone dock; a compact card in the corner on larger screens. */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-40 px-3 md:inset-x-auto md:right-6 md:bottom-6 md:w-[27rem] md:px-0">
        <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-white/15 bg-primary-fill px-3 py-3 text-primary-fill-foreground shadow-elevated sm:gap-3 sm:px-4">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-sm">
            <MessageSquareHeart className="size-5" aria-hidden="true" />
          </span>
          <button type="button" className="min-w-0 flex-1 rounded-lg text-left" onClick={() => setOpen(true)}>
            <p className="truncate text-sm font-semibold">{prompt.title || t('engagement.feedback.title')}</p>
            <p className="truncate text-xs text-primary-fill-foreground/80">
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
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-primary-fill-foreground/70 hover:bg-white/15 hover:text-primary-fill-foreground"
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
                            aria-pressed={selected}
                            onClick={() => setAnswers((a) => ({ ...a, [q.id]: opt.id }))}
                            className={cn(
                              'rounded-xl border px-3.5 py-2.5 text-left text-sm transition-all duration-200',
                              selected
                                ? 'border-primary-fill bg-primary-soft font-semibold text-foreground ring-2 ring-primary/25'
                                : 'border-border/80 bg-card hover:border-primary/40 hover:bg-muted dark:bg-secondary'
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
                      className="w-full rounded-xl border border-border/80 bg-background px-3.5 py-2.5 text-sm leading-relaxed focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 dark:bg-secondary"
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
