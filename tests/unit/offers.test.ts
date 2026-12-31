import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  extractPhoneNumbers,
  formatLkr,
  getCardLabels,
  getDiscountPresentation,
  getDisplayTitle,
  getZeroInterestMonths,
} from '../../src/lib/offers.ts'
import type { Offer } from '../../src/types'

const offer = (fields: Partial<Offer>): Offer => ({ id: '1', bank: 'hnb', title: '', ...fields })

describe('offer facts', () => {
  it('claims 0% only when the bank says so', () => {
    const plans = [
      { months: 12, interestRate: 0 },
      { months: 6, interestRate: 0, description: '6 months 0% installments' },
      { months: 25, interestRate: 0, description: '25 months installments' },
      { months: 48, interestRate: 10 },
    ]
    assert.deepEqual(getZeroInterestMonths(offer({ installment_plans: plans })), [6, 12])
    assert.deepEqual(getZeroInterestMonths(offer({ title: 'Up to 06 months 0% installments' })), [6])
    assert.deepEqual(getZeroInterestMonths(offer({ title: '10% off for 3 months' })), [])
    assert.deepEqual(getZeroInterestMonths(offer({ title: '5.0% interest for 12 months' })), [])
  })

  it('shows the discount figure the bank gave, without rounding up', () => {
    assert.deepEqual(getDiscountPresentation(offer({ discount_percentage: '7.50' })), { value: '7.5%', isUpTo: false })
    assert.deepEqual(
      getDiscountPresentation(offer({ title: 'Up to 35% off', discount_percentage: '35.00' })),
      { value: '35%', isUpTo: true }
    )
  })

  it('formats stated amounts and ignores missing or zero ones', () => {
    assert.equal(formatLkr('10000.00'), 'LKR 10,000')
    assert.equal(formatLkr(0), null)
    assert.equal(formatLkr(null), null)
    assert.equal(formatLkr('abc'), null)
  })

  it('reads phone numbers in any spacing and drops fragments', () => {
    assert.deepEqual(extractPhoneNumbers('0773 121 165 / 071 5 112211 / +94 11 287 4874'), [
      '077 312 1165',
      '071 511 2211',
      '011 287 4874',
    ])
    assert.deepEqual(extractPhoneNumbers('005 8058, 07776565, LKR 1077312116599'), [])
    assert.deepEqual(extractPhoneNumbers('0112818181 or 011 2818181'), ['011 281 8181'])
  })

  it('describes the offer when the title only repeats the shop name', () => {
    const named = { merchant_name: 'SUNIMALS', title: 'Sunimals' }
    assert.equal(getDisplayTitle(offer({ ...named, description: '20% off on the bill.' })), '20% off on the bill.')
    assert.equal(getDisplayTitle(offer({ ...named, description: '...' })), 'Sunimals')
  })

  it('lists card types and networks once', () => {
    const card_eligibility = { cardTypes: ['Credit Card'], networks: ['Visa', 'Visa'] }
    assert.deepEqual(getCardLabels(offer({ card_eligibility })), ['Credit Card', 'Visa'])
    assert.deepEqual(getCardLabels(offer({ card_type: 'Credit Card, Debit Card' })), ['Credit Card', 'Debit Card'])
    assert.deepEqual(getCardLabels(offer({ card_type: '' })), [])
  })
})
