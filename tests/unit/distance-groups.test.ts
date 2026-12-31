import assert from 'node:assert/strict'
import test from 'node:test'

import { groupByDistance, matchesNearby, nearestBranch, nearestPlaces } from '../../src/lib/distance-groups.ts'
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

const at = { lat: 6.93, lng: 79.84 }
const shop = (id: string, km: number, lat: number, extra = {}) =>
  ({ id, distance_km: km, geo_locations: [{ lat, lng: 79.84, name: 'Shop', address: '12 Chatham Street, Colombo 01' }], ...extra }) as unknown as Offer

test('the nearest list shows one offer per address, nearest first, and no area-only offers', () => {
  const list = [shop('far', 9, 7.01), shop('b', 1, 6.94), shop('b2', 1, 6.94), { id: 'area', distance_km: 0 } as Offer]
  assert.deepEqual(nearestPlaces(list, at, 6).map((o) => o.id), ['b', 'far'])
})

test('directions go to the closest of several branches, and nowhere without one', () => {
  const two = shop('x', 1, 7.2)
  two.geo_locations!.push({ ...two.geo_locations![0], lat: 6.94 })
  assert.equal(nearestBranch(two, at)?.lat, 6.94)
  assert.equal(nearestBranch({ id: 'area' } as Offer, at), null)
})

test('filters combine, and every search word must match', () => {
  const o = shop('a', 1, 6.94, { bank: 'HNB', category: 'Restaurants', merchant_name: 'Pizza Hut', matched_branch_address: 'Galle Road, Bambalapitiya' })
  assert.ok(matchesNearby(o, { bank: 'hnb', group: 'food', search: 'pizza bamba' }))
  assert.ok(matchesNearby(o, {}))
  assert.ok(!matchesNearby(o, { bank: 'boc' }))
  assert.ok(!matchesNearby(o, { group: 'stay' }))
  assert.ok(!matchesNearby(o, { search: 'pizza kandy' }))
})
