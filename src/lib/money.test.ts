import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import {
  calculateLine,
  calculateTotals,
  DISCOUNT_OPTIONS,
  editPrice,
  editQuantity,
  percentOf,
  toPaisa,
} from './money.ts'

const medicine = (price: string, quantity: number | string, discount: number) => ({
  price,
  quantity: String(quantity),
  discount,
})

describe('editPrice', () => {
  const accepted = (typed: string, previous = '') => {
    const result = editPrice(previous, typed)
    assert.equal(result.problem, null, `"${typed}" should be accepted`)
    return result.value
  }
  const refused = (typed: string, previous = '12') => {
    const result = editPrice(previous, typed)
    assert.equal(result.value, previous, `"${typed}" should leave the field unchanged`)
    return result.problem
  }

  test('accepts a price as it is typed, one keystroke at a time', () => {
    assert.equal(accepted(''), '')
    assert.equal(accepted('1'), '1')
    assert.equal(accepted('12.'), '12.')
    assert.equal(accepted('12.5'), '12.5')
    assert.equal(accepted('12.50'), '12.50')
  })

  test('tidies leading zeros and a leading decimal point', () => {
    assert.equal(accepted('007'), '7')
    assert.equal(accepted('00'), '0')
    assert.equal(accepted('.'), '0.')
    assert.equal(accepted('.5'), '0.5')
  })

  test('reads a comma as the decimal point', () => {
    assert.equal(accepted('12,5'), '12.5')
  })

  test('reads digits typed on Bangla, Hindi, Arabic and Persian keyboards', () => {
    assert.equal(accepted('১২০.৫০'), '120.50')
    assert.equal(accepted('१२०'), '120')
    assert.equal(accepted('١٢٠'), '120')
    assert.equal(accepted('۱۲۰'), '120')
  })

  test('understands pasted amounts with a currency sign and thousands separators', () => {
    assert.equal(accepted('৳ 1,250.50'), '1250.50')
    assert.equal(accepted('1.250,50'), '1250.50')
    assert.equal(accepted('12,500'), '12500')
  })

  test('on a device that writes 12,50, reads what is typed the same way', () => {
    const typed = (text: string, previous = '') => editPrice(previous, text, ',')
    assert.deepEqual(typed('12,5'), { value: '12.5', problem: null })
    assert.deepEqual(typed('12.5'), { value: '12.5', problem: null })
    // A third decimal is refused, not mistaken for "two thousand five hundred and seven".
    assert.deepEqual(typed('2,507', '2.50'), { value: '2.50', problem: 'decimals' })
    assert.deepEqual(typed('1.250,50'), { value: '1250.50', problem: null })
    assert.deepEqual(typed('1.250'), { value: '1250', problem: null })
    assert.deepEqual(typed('1,250.50'), { value: '1250.50', problem: null })
  })

  test('refuses negative prices', () => {
    assert.equal(refused('-5'), 'negative')
    assert.equal(refused('−5'), 'negative')
  })

  test('refuses letters, symbols and a second decimal point', () => {
    assert.equal(refused('12a'), 'characters')
    assert.equal(refused('1e5'), 'characters')
    assert.equal(refused('12.5.'), 'characters')
  })

  test('refuses a third decimal, since prices stop at whole paisa', () => {
    assert.equal(refused('12.505'), 'decimals')
    assert.equal(refused('0.001', ''), 'decimals')
  })

  test('refuses prices longer than seven digits before the decimal point', () => {
    assert.equal(accepted('9999999.99'), '9999999.99')
    assert.equal(refused('12345678'), 'tooLarge')
  })
})

describe('editQuantity', () => {
  test('accepts whole numbers from 1 to 9999', () => {
    assert.deepEqual(editQuantity('1', '12'), { value: '12', problem: null })
    assert.deepEqual(editQuantity('1', '9999'), { value: '9999', problem: null })
    assert.deepEqual(editQuantity('1', '05'), { value: '5', problem: null })
    assert.deepEqual(editQuantity('1', '৩'), { value: '3', problem: null })
  })

  test('allows the field to be emptied while retyping', () => {
    assert.deepEqual(editQuantity('5', ''), { value: '', problem: null })
  })

  test('refuses zero, negatives, fractions, letters and five digits', () => {
    assert.deepEqual(editQuantity('', '0'), { value: '', problem: 'zero' })
    assert.deepEqual(editQuantity('3', '-3'), { value: '3', problem: 'negative' })
    assert.deepEqual(editQuantity('3', '3.5'), { value: '3', problem: 'fraction' })
    assert.deepEqual(editQuantity('3', '3x'), { value: '3', problem: 'characters' })
    assert.deepEqual(editQuantity('9999', '99990'), { value: '9999', problem: 'tooLarge' })
  })
})

describe('toPaisa', () => {
  test('converts typed taka without going through floating point', () => {
    assert.equal(toPaisa('12.5'), 1250)
    assert.equal(toPaisa('19.99'), 1999)
    assert.equal(toPaisa('120'), 12000)
    assert.equal(toPaisa('5.'), 500)
    assert.equal(toPaisa('0.07'), 7)
    assert.equal(toPaisa(''), 0)
  })
})

describe('percentOf', () => {
  test('rounds half up to a whole paisa', () => {
    assert.equal(percentOf(1050, 5), 53) // 52.5
    assert.equal(percentOf(1049, 5), 52) // 52.45
    assert.equal(percentOf(335, 10), 34) // 33.5
    assert.equal(percentOf(333, 10), 33) // 33.3
  })

  test('stays exact for the largest line the fields allow', () => {
    const largestLine = 999_999_999 * 9999
    assert.equal(percentOf(largestLine, 7), 699_929_999_300)
  })

  test('gives nothing off at 0%', () => {
    assert.equal(percentOf(36000, 0), 0)
  })
})

describe('calculateLine', () => {
  test('works out every figure shown for a medicine', () => {
    assert.deepEqual(calculateLine(medicine('120', 3, 10)), {
      unitPrice: 12000,
      quantity: 3,
      subtotal: 36000,
      discountPercent: 10,
      discount: 3600,
      total: 32400,
      isPriced: true,
    })
  })

  test('avoids the classic floating-point slips', () => {
    assert.equal(calculateLine(medicine('19.99', 3, 0)).subtotal, 5997)
    assert.equal(calculateLine(medicine('0.10', 3, 0)).subtotal, 30)
    assert.equal(calculateLine(medicine('1.15', 1, 0)).subtotal, 115)
  })

  test('treats a medicine without a usable price or quantity as not priced', () => {
    assert.equal(calculateLine(medicine('', 2, 10)).isPriced, false)
    assert.equal(calculateLine(medicine('0.00', 2, 10)).isPriced, false)
    assert.equal(calculateLine(medicine('45', '', 10)).isPriced, false)
    assert.equal(calculateLine(medicine('45', '', 10)).total, 0)
  })

  test('offers every whole discount from 0% to 10%', () => {
    assert.deepEqual(DISCOUNT_OPTIONS, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    assert.deepEqual(
      DISCOUNT_OPTIONS.map((percent) => calculateLine(medicine('200', 1, percent)).total),
      [20000, 19800, 19600, 19400, 19200, 19000, 18800, 18600, 18400, 18200, 18000],
    )
  })
})

describe('calculateTotals', () => {
  test('applies each medicine’s own discount, never one rate for the whole bill', () => {
    const lines = [
      calculateLine(medicine('120', 3, 10)), // 360.00 less 36.00
      calculateLine(medicine('45', 2, 5)), //    90.00 less  4.50
      calculateLine(medicine('250.75', 1, 0)), // 250.75, no discount
    ]
    assert.deepEqual(calculateTotals(lines), { subtotal: 70075, discount: 4050, total: 66025 })
  })

  test('leaves out medicines that are not priced yet', () => {
    const lines = [calculateLine(medicine('120', 3, 10)), calculateLine(medicine('', 1, 10))]
    assert.deepEqual(calculateTotals(lines), { subtotal: 36000, discount: 3600, total: 32400 })
  })

  test('always balances: before discount, less discount, equals the amount to pay', () => {
    const lines = ['0.05', '0.15', '9.99', '33.33', '1249.95'].map((price, index) =>
      calculateLine(medicine(price, index + 1, index + 3)),
    )
    const totals = calculateTotals(lines)
    assert.equal(totals.subtotal - totals.discount, totals.total)
  })

  test('is zero for an empty bill', () => {
    assert.deepEqual(calculateTotals([]), { subtotal: 0, discount: 0, total: 0 })
  })
})
