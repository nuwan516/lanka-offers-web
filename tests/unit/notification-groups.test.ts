import assert from 'node:assert/strict'
import test from 'node:test'

import { groupByAge } from '../../src/lib/notifications/group.ts'
import type { LocalNotification } from '../../src/lib/notifications/types.ts'

const at = (id: string, date: Date | string) =>
  ({ id, createdAt: typeof date === 'string' ? date : date.toISOString() }) as LocalNotification

test('alerts are grouped by local calendar day, and a broken date is still listed', () => {
  const now = new Date(2026, 11, 31, 9, 0)
  const groups = groupByAge(
    [
      at('morning', new Date(2026, 11, 31, 0, 5)),
      at('last-night', new Date(2026, 11, 30, 23, 55)),
      at('six-days', new Date(2026, 11, 25, 0, 0)),
      at('older', new Date(2026, 11, 24, 23, 59)),
      at('broken', 'not a date'),
    ],
    now
  )
  assert.deepEqual(
    groups.map((g) => [g.age, g.items.map((n) => n.id)]),
    [['today', ['morning']], ['week', ['last-night', 'six-days']], ['earlier', ['older', 'broken']]]
  )
  assert.deepEqual(groupByAge([], now), [])
})
