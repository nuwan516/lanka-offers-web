'use client'

import { Bell } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { enableWebPush } from '@/lib/push-notifications'
import {
  fetchNotifications,
  markNotificationRead,
  type PublicNotification,
} from '@/services/api/notifications'
import { cn } from '@/lib/utils'

export function NotificationCenter() {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<PublicNotification[]>([])
  const [loading, setLoading] = useState(false)

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true)
    try {
      const list = await fetchNotifications(signal)
      if (!signal?.aborted) setItems(list)
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void load(controller.signal)
    // Soft-register push in the background; never block UI.
    void enableWebPush().catch(() => null)
    return () => controller.abort()
  }, [load])

  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    void load(controller.signal)
    return () => controller.abort()
  }, [open, load])

  const unread = items.filter((n) => !n.read).length

  const onOpenItem = async (n: PublicNotification) => {
    if (!n.read) {
      await markNotificationRead(n.id)
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)))
    }
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative text-primary hover:bg-primary-soft hover:text-primary"
          aria-label="Notifications"
        >
          <Bell className="size-4" aria-hidden="true" />
          {unread > 0 && (
            <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-accent ring-2 ring-background" />
          )}
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Notifications</SheetTitle>
        </SheetHeader>
        <div className="mt-4 space-y-3 overflow-y-auto pb-8">
          {loading && items.length === 0 && (
            <p className="text-sm text-muted-foreground">Loading…</p>
          )}
          {!loading && items.length === 0 && (
            <p className="text-sm text-muted-foreground">No notifications yet.</p>
          )}
          {items.map((n) => {
            const inner = (
              <div
                className={cn(
                  'rounded-xl border border-border/70 p-3 transition-colors',
                  n.read ? 'bg-card' : 'bg-primary-soft/40 border-primary/20'
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold text-sm text-foreground">{n.title}</p>
                  {!n.read && (
                    <span className="mt-1 size-2 shrink-0 rounded-full bg-[#E53E3E]" aria-hidden />
                  )}
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{n.body}</p>
                {n.sentAt && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    {new Date(n.sentAt).toLocaleString()}
                  </p>
                )}
              </div>
            )
            if (n.deepLink) {
              return (
                <Link
                  key={n.id}
                  href={n.deepLink.startsWith('/') ? n.deepLink : '/'}
                  onClick={() => void onOpenItem(n)}
                  className="block"
                >
                  {inner}
                </Link>
              )
            }
            return (
              <button
                key={n.id}
                type="button"
                className="block w-full text-left"
                onClick={() => void onOpenItem(n)}
              >
                {inner}
              </button>
            )
          })}
        </div>
      </SheetContent>
    </Sheet>
  )
}
