'use client'

import Link from 'next/link'
import { Bell, BellRing, CheckCheck, Info, MapPin, Tag, Trash2, X } from 'lucide-react'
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
import { canPromptWebPush, enableWebPush, syncExistingWebPush } from '@/lib/push-notifications'
import { cn } from '@/lib/utils'

const TYPE_ICON = {
  deal_alert: Tag,
  nearby: MapPin,
  system: Info,
} as const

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
          className="relative rounded-full text-foreground/80 hover:bg-primary-soft hover:text-primary"
          aria-label={
            badge
              ? t('notifications.bellWithCount', { count: unreadCount })
              : t('notifications.bell')
          }
        >
          <Bell className="size-[1.125rem]" aria-hidden="true" />
          {badge ? (
            <span
              aria-hidden="true"
              className="absolute top-0.5 right-0.5 flex h-[1.125rem] min-w-[1.125rem] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-foreground ring-2 ring-background"
            >
              {badge}
            </span>
          ) : null}
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-md">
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
  const [unreadOnly, setUnreadOnly] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    void refreshRemote(controller.signal)
    return () => controller.abort()
  }, [refreshRemote])

  const shownItems = useMemo(
    () => (unreadOnly ? items.filter((n) => !n.read) : items),
    [items, unreadOnly]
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
      {/* Right padding keeps the title clear of the sheet's close button. */}
      <SheetHeader className="gap-3 border-b border-border/70 px-5 py-4 pr-14 text-left">
        <div className="space-y-1">
          <SheetTitle className="flex items-center gap-2.5 font-display text-lg font-bold">
            <span
              className="flex size-8 items-center justify-center rounded-full bg-primary-soft text-primary"
              aria-hidden="true"
            >
              <Bell className="size-4" />
            </span>
            {t('notifications.title')}
          </SheetTitle>
          <SheetDescription>{t('notifications.subtitle')}</SheetDescription>
        </div>

        {items.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={unreadOnly}
              onClick={() => setUnreadOnly((v) => !v)}
              className={cn(
                'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors',
                unreadOnly
                  ? 'border-primary-fill bg-primary-fill text-primary-fill-foreground'
                  : 'border-border/80 bg-card text-foreground/80 hover:border-primary/40 hover:bg-primary-soft hover:text-foreground dark:bg-secondary'
              )}
            >
              {t('notifications.unreadOnly')}
              {unreadCount > 0 ? (
                <span
                  className={cn(
                    'rounded-full px-1.5 text-[10px] font-bold tabular-nums',
                    unreadOnly ? 'bg-white/25 text-primary-fill-foreground' : 'bg-accent text-accent-foreground'
                  )}
                >
                  {unreadCount}
                </span>
              ) : null}
            </button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={() => markAllRead()}
              disabled={unreadCount === 0}
            >
              <CheckCheck className="size-3.5" aria-hidden="true" />
              {t('notifications.markAllRead')}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              onClick={() => {
                if (window.confirm(t('notifications.clearConfirm'))) dismissAll()
              }}
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              {t('notifications.clearAll')}
            </Button>
          </div>
        ) : null}
      </SheetHeader>

      <div className="flex-1 space-y-2 overflow-y-auto p-4">
        {pushOptInVisible ? (
          <div className="mb-3 flex items-center gap-3 rounded-2xl border border-accent/60 bg-accent-soft/70 p-3.5 dark:bg-accent-soft">
            <span
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground"
              aria-hidden="true"
            >
              <BellRing className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-foreground">{t('notifications.push.title')}</p>
              <p className="text-xs leading-relaxed text-muted-foreground">{t('notifications.push.body')}</p>
            </div>
            <Button
              type="button"
              size="sm"
              className="shrink-0 rounded-full"
              disabled={enablingPush}
              onClick={() => void onEnablePush()}
            >
              {enablingPush ? t('notifications.push.enabling') : t('notifications.push.enable')}
            </Button>
          </div>
        ) : null}

        {shownItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-4 py-16 text-center" role="status">
            <span
              className="flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary"
              aria-hidden="true"
            >
              {unreadOnly ? <CheckCheck className="size-6" /> : <Bell className="size-6" />}
            </span>
            <div className="space-y-1">
              <p className="font-display text-lg font-bold text-foreground">
                {unreadOnly ? t('notifications.allRead') : t('notifications.empty')}
              </p>
              {unreadOnly ? null : (
                <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
                  {t('notifications.emptyHint')}
                </p>
              )}
            </div>
          </div>
        ) : (
          <ul className="space-y-2">
            {shownItems.map((n) => {
              const Icon = TYPE_ICON[n.type] ?? Info
              const body = (
                <div
                  className={cn(
                    'flex items-start gap-3 rounded-2xl border p-3.5 transition-all duration-200',
                    n.read
                      ? 'border-border/70 bg-card'
                      : 'border-primary/35 bg-card shadow-[inset_3px_0_0_0_var(--primary-fill)]'
                  )}
                >
                  <span
                    className={cn(
                      'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl',
                      n.type === 'deal_alert'
                        ? 'bg-accent-soft text-accent-foreground dark:text-accent'
                        : 'bg-primary-soft text-primary'
                    )}
                    aria-hidden="true"
                  >
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold tracking-wide text-foreground/70 uppercase">
                        {typeLabel(n.type, t)}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {formatRelativeTime(n.createdAt, lang)}
                      </span>
                      {!n.read ? (
                        <>
                          <span className="size-2 shrink-0 rounded-full bg-primary-fill" aria-hidden="true" />
                          <span className="sr-only">{t('notifications.unread')}</span>
                        </>
                      ) : null}
                    </div>
                    <p
                      className={cn(
                        'text-sm leading-snug',
                        n.read ? 'font-medium text-foreground/90' : 'font-semibold text-foreground'
                      )}
                    >
                      {n.title}
                    </p>
                    <p className="text-sm leading-snug text-muted-foreground">{n.message}</p>
                  </div>
                  <button
                    type="button"
                    className="-mr-1 -mt-1 shrink-0 rounded-full p-1.5 text-muted-foreground/70 transition-colors hover:bg-muted hover:text-foreground"
                    aria-label={t('notifications.dismiss')}
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      dismiss(n.id)
                    }}
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </div>
              )

              return (
                <li key={n.id}>
                  {n.href ? (
                    <Link
                      href={n.href.startsWith('/') ? n.href : '/'}
                      onClick={() => onOpenItem(n)}
                      className="block rounded-2xl transition-transform duration-200 hover:-translate-y-0.5"
                    >
                      {body}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      className="block w-full rounded-2xl text-left transition-transform duration-200 hover:-translate-y-0.5"
                      onClick={() => onOpenItem(n)}
                    >
                      {body}
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </>
  )
}

export function NotificationCenter() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    void syncExistingWebPush().catch(() => null)
  }, [])

  return <NotificationBell open={open} onOpenChange={setOpen} />
}
