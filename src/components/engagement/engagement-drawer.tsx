'use client'

import { usePathname } from 'next/navigation'
import { ArrowLeft, Check, MessageSquareText, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { useI18n } from '@/i18n'
import { fetchSubmitOfferPrompt, submitFeedback } from '@/services/api/engagement'
import { isSubmitPromptInCooldown, setSubmitPromptDismissedAt } from '@/services/storage'
import type { PublicSubmitOfferPrompt } from '@/types'
import { cn } from '@/lib/utils'

/** Visitors browse first; the invitation arrives after this long. */
const REVEAL_MS = 8000
/** Long enough to see the chosen answer tick before the next question arrives. */
const ADVANCE_MS = 260

/**
 * In-app feedback vote (never the Play Store). A small card invites, then asks one
 * question at a time in the same place. It never blocks the page behind it.
 */
export function EngagementDrawer() {
  const { t, lang } = useI18n()
  const pathname = usePathname()
  const [prompt, setPrompt] = useState<PublicSubmitOfferPrompt | null>(null)
  /** -1 is the invitation; then one step per question; the last step is the thank-you. */
  const [step, setStep] = useState(-1)
  const [back, setBack] = useState(false)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const advanceTimer = useRef<number | undefined>(undefined)

  useEffect(() => {
    const controller = new AbortController()
    let revealTimer: number | undefined
    fetchSubmitOfferPrompt(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return
        if (!data.show || !data.questions?.length) return
        if (isSubmitPromptInCooldown(data.cooldownDays)) return
        revealTimer = window.setTimeout(() => setPrompt(data), REVEAL_MS)
      })
      .catch(() => {
        /* cancelled on unmount, or the request failed: no prompt */
      })
    return () => {
      controller.abort()
      window.clearTimeout(revealTimer)
      window.clearTimeout(advanceTimer.current)
    }
  }, [])

  // Each new question takes focus, so keyboard and screen-reader users follow along.
  useEffect(() => {
    if (step >= 0) headingRef.current?.focus()
  }, [step])

  if (!prompt) return null
  // The map and the offer page have their own controls along the bottom of the screen.
  if (step < 0 && /^\/(nearby|offers)(\/|$)/.test(pathname ?? '')) return null

  const questions = prompt.questions ?? []
  const question = questions[step]
  const last = step === questions.length - 1
  const answered = question ? (answers[question.id] ?? '').trim().length > 0 : false

  const close = () => {
    window.clearTimeout(advanceTimer.current)
    setSubmitPromptDismissedAt()
    setPrompt(null)
  }

  const goTo = (next: number) => {
    window.clearTimeout(advanceTimer.current)
    setBack(next < step)
    setError(null)
    setStep(next)
  }

  const choose = (id: string, value: string) => {
    setAnswers((a) => ({ ...a, [id]: value }))
    if (last) return
    window.clearTimeout(advanceTimer.current)
    advanceTimer.current = window.setTimeout(() => goTo(step + 1), ADVANCE_MS)
  }

  const send = async () => {
    if (submitting) return
    setSubmitting(true)
    setError(null)
    try {
      await submitFeedback({ answers, source: 'web', locale: lang })
      setSubmitPromptDismissedAt()
      goTo(questions.length)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('engagement.feedback.error'))
    } finally {
      setSubmitting(false)
    }
  }

  const title = prompt.title || t('engagement.feedback.title')

  return (
    <section
      role="dialog"
      aria-label={title}
      onKeyDown={(e) => {
        if (e.key === 'Escape') close()
      }}
      className="vote-card fixed inset-x-3 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-40 overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-elevated md:inset-x-auto md:right-6 md:bottom-6 md:w-[23rem]"
    >
      <button
        type="button"
        onClick={close}
        aria-label={t('common.close')}
        className="absolute top-2 right-2 z-10 inline-flex size-9 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <X className="size-4" aria-hidden="true" />
      </button>

      {step < 0 ? (
        <div className="p-4">
          <div className="flex gap-3 pr-9">
            <span
              className="flex size-10 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground"
              aria-hidden="true"
            >
              <MessageSquareText className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="font-display leading-snug font-bold">{title}</p>
              <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">
                {prompt.body || t('engagement.feedback.thanksHint')}
              </p>
            </div>
          </div>
          <div className="mt-3.5 flex items-center gap-2">
            <Button size="sm" onClick={() => goTo(0)}>
              {prompt.ctaText || t('engagement.feedback.start')}
            </Button>
            <Button size="sm" variant="ghost" onClick={close}>
              {t('engagement.feedback.later')}
            </Button>
            <span className="ml-auto hidden text-xs text-muted-foreground min-[400px]:inline">
              {questions.length === 1
                ? t('engagement.feedback.countOne')
                : t('engagement.feedback.count', { count: questions.length })}
            </span>
          </div>
        </div>
      ) : question ? (
        <>
          <div className="flex h-13 items-center gap-1 border-b border-border pr-12 pl-2">
            {step > 0 ? (
              <button
                type="button"
                onClick={() => goTo(step - 1)}
                aria-label={t('common.back')}
                className="inline-flex size-9 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
              </button>
            ) : null}
            <p className={cn('text-xs font-semibold text-muted-foreground', step === 0 && 'pl-2')}>
              {t('engagement.feedback.step', { step: step + 1, total: questions.length })}
            </p>
          </div>
          <span
            aria-hidden="true"
            className="-mt-0.5 block h-0.5 origin-left bg-primary-fill transition-transform duration-500 ease-out"
            style={{ transform: `scaleX(${(step + 1) / questions.length})` }}
          />
          <div
            key={question.id}
            className="vote-step max-h-[min(26rem,60svh)] overflow-y-auto p-4"
            style={{ '--vote-from': back ? '-28px' : '28px' } as React.CSSProperties}
          >
            <h2
              ref={headingRef}
              tabIndex={-1}
              id={`vote-${question.id}`}
              className="font-display text-lg leading-snug font-bold text-balance outline-none"
            >
              {question.prompt}
            </h2>
            {question.type === 'single' ? (
              <div className="mt-3 grid gap-2" role="group" aria-labelledby={`vote-${question.id}`}>
                {(question.options ?? []).map((opt) => {
                  const selected = answers[question.id] === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => choose(question.id, opt.id)}
                      className={cn(
                        'flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-md border px-3.5 py-2 text-left text-sm font-medium transition-colors',
                        selected
                          ? 'border-primary-fill bg-primary-soft'
                          : 'border-border hover:border-primary/50 hover:bg-muted'
                      )}
                    >
                      {opt.label}
                      <span
                        aria-hidden="true"
                        className={cn(
                          'flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors',
                          selected
                            ? 'border-primary-fill bg-primary-fill text-primary-fill-foreground'
                            : 'border-input text-transparent'
                        )}
                      >
                        <Check className="size-3" strokeWidth={3} />
                      </span>
                    </button>
                  )
                })}
              </div>
            ) : (
              <textarea
                aria-labelledby={`vote-${question.id}`}
                value={answers[question.id] ?? ''}
                maxLength={question.maxLength ?? 500}
                rows={4}
                onChange={(e) => setAnswers((a) => ({ ...a, [question.id]: e.target.value }))}
                className="mt-3 w-full resize-none rounded-md border border-input bg-background px-3.5 py-2.5 text-base leading-relaxed focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 sm:text-sm"
                placeholder={t('engagement.feedback.commentPlaceholder')}
              />
            )}
            {error ? (
              <p role="alert" className="mt-3 text-sm text-destructive">
                {error}
              </p>
            ) : null}
            {last ? (
              <Button
                className="mt-4 w-full"
                disabled={submitting || (question.required && !answered)}
                onClick={() => void send()}
              >
                {submitting ? t('common.loading') : t('engagement.feedback.send')}
              </Button>
            ) : answered || !question.required ? (
              <Button variant="outline" className="mt-4 w-full" onClick={() => goTo(step + 1)}>
                {t(answered ? 'engagement.feedback.next' : 'engagement.feedback.skip')}
              </Button>
            ) : null}
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center px-6 pt-8 pb-6 text-center">
          <svg viewBox="0 0 48 48" className="vote-tick size-14 text-success" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="24" cy="24" r="21" pathLength="100" />
            <path d="m15 25 6.5 6.5L34 18" pathLength="100" />
          </svg>
          <h2 ref={headingRef} tabIndex={-1} className="mt-4 font-display text-lg font-bold outline-none">
            {t('engagement.feedback.thanks')}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{t('engagement.feedback.thanksHint')}</p>
          <Button variant="outline" className="mt-5 w-full" onClick={close}>
            {t('common.close')}
          </Button>
        </div>
      )}
    </section>
  )
}
