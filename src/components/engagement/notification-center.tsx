'use client'

import Link from 'next/link'
import { Bell, CheckCheck, Trash2, X } from 'lucide-react'
import { memo, useEffect, useState } from 'react'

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

  useEffect(() => {
    const controller = new AbortController()
    void refreshRemote(controller.signal)
    return () => controller.abort()
  }, [refreshRemote])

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
      <SheetHeader className="border-b border-border/70 px-4 py-4 text-left">
        <SheetTitle>{t('notifications.title')}</SheetTitle>
        <SheetDescription>{t('notifications.subtitle')}</SheetDescription>
        {items.length > 0 ? (
          <div className="flex flex-wrap gap-2 pt-2">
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
              className="rounded-full text-muted-foreground"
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

      <div className="flex-1 space-y-2 overflow-y-auto px-4 py-4">
        {pushOptInVisible ? (
          <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl border border-primary/20 bg-primary-soft/50 p-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-foreground">Get instant offer alerts</p>
              <p className="text-xs text-muted-foreground">Receive top bank deals directly on this device.</p>
            </div>
            <Button
              type="button"
              size="sm"
              className="shrink-0 rounded-full"
              disabled={enablingPush}
              onClick={() => void onEnablePush()}
            >
              {enablingPush ? 'Enabling…' : 'Enable'}
            </Button>
          </div>
        ) : null}
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 px-4 py-16 text-center">
            <Bell className="size-8 text-muted-foreground/50" aria-hidden="true" />
            <p className="font-semibold text-foreground">{t('notifications.empty')}</p>
            <p className="max-w-xs text-sm text-muted-foreground">{t('notifications.emptyHint')}</p>
          </div>
        ) : (
          items.map((n) => {
            const body = (
              <div
                className={cn(
                  'rounded-2xl border p-3.5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md',
                  n.read
                    ? 'border-border/70 bg-card'
                    : 'border-primary/25 bg-gradient-to-br from-primary-soft/70 to-card'
                )}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={cn(
                      'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl',
                      n.type === 'deal_alert' ? 'bg-accent/20 text-accent-foreground' : 'bg-primary/10 text-primary'
                    )}
                    aria-hidden="true"
                  >
                    <Bell className="size-4" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-muted/80 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
                        {typeLabel(n.type, t)}
                      </span>
                      {!n.read ? (
                        <span
                          className="size-2 shrink-0 rounded-full bg-[#E53E3E]"
                          aria-label={t('notifications.unread')}
                        />
                      ) : null}
                    </div>
                    <p className="text-sm font-semibold text-foreground">{n.title}</p>
                    <p className="text-sm leading-snug text-muted-foreground">{n.message}</p>
                    <p className="text-xs text-muted-foreground/80">
                      {formatRelativeTime(n.createdAt, lang)}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="shrink-0 rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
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
              </div>
            )

            if (n.href) {
              const href = n.href.startsWith('/') ? n.href : '/'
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

export function NotificationCenter() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    void syncExistingWebPush().catch(() => null)
  }, [])

  return <NotificationBell open={open} onOpenChange={setOpen} />
}
