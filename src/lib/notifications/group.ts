import type { LocalNotification } from './types'

export type NotificationAge = 'today' | 'week' | 'earlier'

/** Splits a newest-first list by age. Empty groups are left out. */
export function groupByAge(
  items: LocalNotification[],
  now = new Date()
): { age: NotificationAge; items: LocalNotification[] }[] {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const week = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6).getTime()
  const ageOf = (n: LocalNotification): NotificationAge => {
    const at = new Date(n.createdAt).getTime()
    return at >= today ? 'today' : at >= week ? 'week' : 'earlier'
  }
  return (['today', 'week', 'earlier'] as const)
    .map((age) => ({ age, items: items.filter((n) => ageOf(n) === age) }))
    .filter((g) => g.items.length > 0)
}
