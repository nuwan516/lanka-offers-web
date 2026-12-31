import assert from 'node:assert/strict'
import test from 'node:test'

import { groupByDistance } from '../../src/lib/distance-groups.ts'
import type { Offer } from '../../src/types/index.ts'

const branch = (id: string, distance_km: number) =>
  ({ id, distance_km, geo_locations: [{ lat: 6.93, lng: 79.84, name: 'Shop', address: '12 Chatham Street, Colombo 01' }] }) as unknown as Offer

test('each offer lands in exactly one range and empty ranges are left out', () => {
  const groups = groupByDistance([branch('a', 0.4), branch('b', 1), branch('c', 4.9), branch('d', 30)])
  assert.deepEqual(
    groups.map((g) => [g.range?.from, g.range?.to, g.offers.map((o) => o.id)]),
    [[0, 1, ['a']], [1, 5, ['b', 'c']], [10, Infinity, ['d']]]
  )
})

test('an offer without a confirmed branch is never given a distance range', () => {
  const groups = groupByDistance([{ id: 'x', distance_km: 0 } as Offer])
  assert.deepEqual(groups.map((g) => g.range), [null])
})
