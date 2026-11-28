import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { createMoney } from './currency.ts'

// Locales put different kinds of space between an amount and its sign.
const plainSpaces = (text: string) => text.replace(/\s/g, ' ')

describe('createMoney', () => {
  test('formats amounts held in paisa as taka', () => {
    const taka = createMoney('en-US')
    assert.equal(taka.format(32400), '৳324.00')
    assert.equal(taka.format(123456789), '৳1,234,567.89')
    assert.equal(taka.format(7), '৳0.07')
    assert.equal(taka.format(0), '৳0.00')
  })

  test('describes how taka is written', () => {
    const taka = createMoney('en-US')
    assert.equal(taka.symbol, '৳')
    assert.equal(taka.symbolLeads, true)
    assert.equal(taka.decimalMark, '.')
  })

  test('marks an amount taken off with a minus, and leaves zero plain', () => {
    const taka = createMoney('en-US')
    assert.equal(taka.formatDeduction(3600), '−৳36.00')
    assert.equal(taka.formatDeduction(0), '৳0.00')
  })

  test('is taka whatever the device is set to', () => {
    for (const locale of ['en-US', 'en-GB', 'en-IN', 'bn-BD', 'de-DE', 'ja-JP', 'ar-EG']) {
      assert.equal(createMoney(locale).symbol, '৳', locale)
    }
  })

  test('follows the device locale for grouping, decimal mark and sign position', () => {
    assert.equal(createMoney('en-IN').format(33750000), '৳3,37,500.00')

    const german = createMoney('de-DE')
    assert.equal(plainSpaces(german.format(337635)), '3.376,35 ৳')
    assert.equal(german.symbolLeads, false)
    assert.equal(german.decimalMark, ',')
  })

  test('keeps digits 0-9 on devices that default to other numerals', () => {
    assert.match(createMoney('bn-BD').format(32400), /^[\d.,৳\s]+$/)
    assert.match(createMoney('ar-EG').format(32400), /324/)
  })
})
