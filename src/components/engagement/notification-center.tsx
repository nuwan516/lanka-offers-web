'use client'

import Link from 'next/link'
import { ArrowRight, Bell, CheckCheck, Sparkles, Tag, Trash2, X } from 'lucide-react'
import { memo, useEffect, useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { useNotifications, useUnreadNotificationCount } from '@/hooks/use-notifications'
import { useI18n } from '@/i18n'
import type { LocalNotification } from '@/lib/notifications'
import {
  canPromptWebPush,
  enableWebPush,
  FOREGROUND_PUSH_EVENT,
  syncExistingWebPush,
  type ForegroundPushDetail,
} from '@/lib/push-notifications'
import { cn } from '@/lib/utils'

function formatRelativeTime(iso: string, locale: string): string {
  const then = new Date(iso).getTime()
  if (!Number.isFinite(then)) return ''
  const diffSec = Math.round((then - Date.now()) / 1000)
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  const abs = Math.abs(diffSec)
  if (abs < 60) return rtf.format(diffSec, 'second')
  const diffMin = Math.round(diffSec / 60)
  if (Math.abs(diffMin) < 60) return rtf.format(diffMin, 'minute')
  const diffHour = Math.round(diffMin / 60)
  if (Math.abs(diffHour) < 24) return rtf.format(diffHour, 'hour')
  const diffDay = Math.round(diffHour / 24)
  if (Math.abs(diffDay) < 30) return rtf.format(diffDay, 'day')
  return new Date(iso).toLocaleDateString(locale)
}

function typeLabel(
  type: LocalNotification['type'],
  t: (key: string, vars?: Record<string, string | number>) => string
): string {
  if (type === 'deal_alert') return t('notifications.type.dealAlert')
  if (type === 'nearby') return t('notifications.type.nearby')
  return t('notifications.type.system')
}

function normalizeHref(raw: string | null): string | null {
  if (!raw) return null
  const trimmed = raw.trim()
  if (!trimmed) return null
  const m = trimmed.match(/^\/offers?\/([^/?#]+)/i)
  if (m) return `/offers/${m[1]}`
  return trimmed.startsWith('/') ? trimmed : '/'
}

const NotificationBell = memo(function NotificationBell({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { t } = useI18n()
  const unreadCount = useUnreadNotificationCount()
  const badge = unreadCount > 0 ? (unreadCount > 9 ? '9+' : String(unreadCount)) : null

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative text-primary hover:bg-primary-soft hover:text-primary"
          aria-label={
            badge
              ? t('notifications.bellWithCount', { count: unreadCount })
              : t('notifications.bell')
          }
        >
          <Bell className="size-4" aria-hidden="true" />
          {badge ? (
            <span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-foreground ring-2 ring-background">
              {badge}
            </span>
          ) : null}
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
        {open ? <NotificationDrawerBody onClose={() => onOpenChange(false)} /> : null}
      </SheetContent>
    </Sheet>
  )
})

function NotificationDrawerBody({ onClose }: { onClose: () => void }) {
  const { t, lang } = useI18n()
  const { items, unreadCount, markRead, markAllRead, dismiss, dismissAll, refreshRemote } =
    useNotifications()
  const [pushOptInVisible, setPushOptInVisible] = useState(() => canPromptWebPush())
  const [enablingPush, setEnablingPush] = useState(false)
  const [filter, setFilter] = useState<'all' | 'unread'>('all')

  useEffect(() => {
    const controller = new AbortController()
    void refreshRemote(controller.signal)
    return () => controller.abort()
  }, [refreshRemote])

  const visibleItems = useMemo(
    () => (filter === 'unread' ? items.filter((n) => !n.read) : items),
    [filter, items]
  )

  const onEnablePush = async () => {
    setEnablingPush(true)
    try {
      await enableWebPush()
      setPushOptInVisible(canPromptWebPush())
    } finally {
      setEnablingPush(false)
    }
  }

  const onOpenItem = (n: LocalNotification) => {
    if (!n.read) markRead(n.id)
    onClose()
  }

  return (
    <>
      <SheetHeader className="border-b border-border/70 bg-gradient-to-b from-primary-soft/40 to-background px-4 py-4 text-left">
        <div className="flex items-center justify-between gap-2 pr-7">
          <div>
            <SheetTitle className="flex items-center gap-2 text-base">
              <span>{t('notifications.title')}</span>
              {unreadCount > 0 ? (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-primary-foreground">
                  {unreadCount}
                </span>
              ) : null}
            </SheetTitle>
            <SheetDescription className="mt-0.5 text-xs">{t('notifications.subtitle')}</SheetDescription>
          </div>
        </div>

        {items.length > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3">
            <div className="inline-flex rounded-full border border-border/80 bg-muted/50 p-0.5">
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={cn(
                  'rounded-full px-3 py-1 text-xs font-semibold transition-colors',
                  filter === 'all'
                    ? 'bg-background text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                All ({items.length})
              </button>
              <button
                type="button"
                onClick={() => setFilter('unread')}
                className={cn(
                  'rounded-full px-3 py-1 text-xs font-semibold transition-colors',
                  filter === 'unread'
                    ? 'bg-background text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                Unread ({unreadCount})
              </button>
            </div>

            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 rounded-full px-2.5 text-xs"
                onClick={() => markAllRead()}
                disabled={unreadCount === 0}
              >
                <CheckCheck className="size-3.5" aria-hidden="true" />
                {t('notifications.markAllRead')}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7 rounded-full text-muted-foreground hover:text-destructive"
                aria-label={t('notifications.clearAll')}
                onClick={() => {
                  if (window.confirm(t('notifications.clearConfirm'))) dismissAll()
                }}
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
              </Button>
            </div>
          </div>
        ) : null}
      </SheetHeader>

      <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-4">
        {pushOptInVisible ? (
          <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl border border-primary/25 bg-gradient-to-r from-primary-soft/80 via-primary-soft/40 to-amber-50/70 p-3.5 shadow-xs dark:to-card">
            <div className="flex min-w-0 flex-1 items-start gap-2.5">
              <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
                <Sparkles className="size-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-foreground">Get instant offer alerts</p>
                <p className="text-xs text-muted-foreground">
                  Never miss flash bank deals on this device.
                </p>
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              className="shrink-0 rounded-full px-3.5 text-xs font-semibold"
              disabled={enablingPush}
              onClick={() => void onEnablePush()}
            >
              {enablingPush ? 'Enabling…' : 'Enable'}
            </Button>
          </div>
        ) : null}

        {visibleItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 px-4 py-16 text-center">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-muted/60">
              <Bell className="size-7 text-muted-foreground/60" aria-hidden="true" />
            </div>
            <p className="font-semibold text-foreground">
              {filter === 'unread' ? 'You are all caught up' : t('notifications.empty')}
            </p>
            <p className="max-w-xs text-sm text-muted-foreground">
              {filter === 'unread'
                ? 'No unread offer alerts right now.'
                : t('notifications.emptyHint')}
            </p>
          </div>
        ) : (
          visibleItems.map((n) => {
            const href = normalizeHref(n.href)
            const isOfferLink = Boolean(href?.startsWith('/offers/'))
            const body = (
              <div
                className={cn(
                  'group overflow-hidden rounded-2xl border transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md',
                  n.read
                    ? 'border-border/75 bg-card'
                    : 'border-primary/30 bg-gradient-to-br from-primary-soft/65 via-card to-card shadow-xs'
                )}
              >
                {n.imageUrl ? (
                  <div className="relative h-32 w-full overflow-hidden bg-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={n.imageUrl}
                      alt=""
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/45 to-transparent" />
                  </div>
                ) : null}

                <div className="p-3.5">
                  <div className="flex items-start gap-3">
                    {!n.imageUrl ? (
                      <div
                        className={cn(
                          'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl',
                          n.type === 'deal_alert' || isOfferLink
                            ? 'bg-gradient-to-br from-primary/15 to-amber-500/20 text-primary'
                            : 'bg-primary/10 text-primary'
                        )}
                        aria-hidden="true"
                      >
                        {isOfferLink || n.type === 'deal_alert' ? (
                          <Tag className="size-4" />
                        ) : (
                          <Bell className="size-4" />
                        )}
                      </div>
                    ) : null}

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase',
                            isOfferLink || n.type === 'deal_alert'
                              ? 'bg-primary/12 text-primary'
                              : 'bg-muted text-muted-foreground'
                          )}
                        >
                          {isOfferLink ? 'Offer Alert' : typeLabel(n.type, t)}
                        </span>
                        {!n.read ? (
                          <span
                            className="size-2 shrink-0 rounded-full bg-primary ring-2 ring-primary/25"
                            aria-label={t('notifications.unread')}
                          />
                        ) : null}
                        <span className="ml-auto text-[11px] text-muted-foreground/80">
                          {formatRelativeTime(n.createdAt, lang)}
                        </span>
                      </div>

                      <p className="text-sm leading-snug font-bold text-foreground">{n.title}</p>
                      <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {n.message}
                      </p>

                      {href ? (
                        <div className="pt-1.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                            {isOfferLink ? 'View Offer' : 'Open'}
                            <ArrowRight className="size-3" aria-hidden="true" />
                          </span>
                        </div>
                      ) : null}
                    </div>

                    <button
                      type="button"
                      className="shrink-0 rounded-full p-1 text-muted-foreground/70 hover:bg-muted hover:text-foreground"
                      aria-label={t('notifications.dismiss')}
                      onClick={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        dismiss(n.id)
                      }}
                    >
                      <X className="size-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            )

            if (href) {
              return (
                <Link key={n.id} href={href} onClick={() => onOpenItem(n)} className="block">
                  {body}
                </Link>
              )
            }

            return (
              <button
                key={n.id}
                type="button"
                className="block w-full text-left"
                onClick={() => onOpenItem(n)}
              >
                {body}
              </button>
            )
          })
        )}
      </div>
    </>
  )
}

function ForegroundPushToast() {
  const [toast, setToast] = useState<ForegroundPushDetail | null>(null)

  useEffect(() => {
    let timer: number | undefined
    const onPush = (event: Event) => {
      const detail = (event as CustomEvent<ForegroundPushDetail>).detail
      if (!detail) return
      setToast(detail)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setToast(null), 8500)
    }
    window.addEventListener(FOREGROUND_PUSH_EVENT, onPush)
    return () => {
      window.removeEventListener(FOREGROUND_PUSH_EVENT, onPush)
      window.clearTimeout(timer)
    }
  }, [])

  if (!toast) return null
  const href = normalizeHref(toast.deepLink)

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-4 z-50 w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-primary/25 bg-card shadow-2xl ring-1 ring-black/5"
    >
      {toast.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={toast.imageUrl} alt="" className="h-28 w-full object-cover" />
      ) : null}
      <div className="p-3.5">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Tag className="size-4" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold tracking-wide text-primary uppercase">New Offer Alert</p>
            <p className="mt-0.5 text-sm leading-snug font-bold text-foreground">{toast.title}</p>
            {toast.body ? (
              <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{toast.body}</p>
            ) : null}
            {href ? (
              <Link
                href={href}
                onClick={() => setToast(null)}
                className="mt-2 inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground hover:opacity-95"
              >
                View Offer
                <ArrowRight className="size-3" aria-hidden="true" />
              </Link>
            ) : null}
          </div>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setToast(null)}
            className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  )
}

export function NotificationCenter() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    void syncExistingWebPush().catch(() => null)
  }, [])

  return (
    <>
      <NotificationBell open={open} onOpenChange={setOpen} />
      <ForegroundPushToast />
    </>
  )
}
