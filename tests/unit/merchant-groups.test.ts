import assert from 'node:assert/strict'
import test from 'node:test'

import { merchantGroup } from '../../src/lib/merchant-groups.ts'

test('different bank names for one kind of shop share a group', () => {
  for (const name of ['Hotel', 'Hotels', 'Hotels & Villas', 'Leisure']) assert.equal(merchantGroup(name), 'stay')
  for (const name of ['Dining', 'Restaurants & Pubs', 'Food & Restaurants']) assert.equal(merchantGroup(name), 'food')
  assert.equal(merchantGroup('Travel and Leisure'), 'travel')
  assert.equal(merchantGroup('Solar, Housing & Construction'), 'solar')
  assert.equal(merchantGroup('Salon & SPA'), 'health')
})

test('card and campaign names are not treated as a kind of shop', () => {
  for (const name of ['Visa Offers', 'Special Promotions', 'All', '', null]) assert.equal(merchantGroup(name), 'other')
})
