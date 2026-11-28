/*
 * Prices are typed as text and calculated in whole paisa, so totals and
 * discounts never pick up floating-point error.
 */

export const DISCOUNT_OPTIONS = Array.from({ length: 11 }, (_, percent) => percent)
export const MAX_PRICE_DIGITS = 7
export const MAX_QUANTITY = 9999

// One taka is 100 paisa, so a price carries at most two decimals.
const PRICE_DECIMALS = 2

// Keyboards set to Arabic, Persian, Hindi or Bangla can type their own digits.
// These are the code points of each script's zero.
const NATIVE_ZEROS = [0x0660, 0x06f0, 0x0966, 0x09e6]

function toAsciiDigits(text: string) {
  return text.replace(/\p{Nd}/gu, (digit) => {
    // Each match is a single digit, so it always has a code point.
    const code = digit.codePointAt(0)!
    const zero = NATIVE_ZEROS.find((start) => code >= start && code < start + 10)
    return zero === undefined ? digit : String(code - zero)
  })
}

/** The mark a device writes between taka and paisa. */
export type DecimalMark = '.' | ','

/** Why an edit to the price field was refused. */
export type PriceProblem = 'negative' | 'characters' | 'decimals' | 'tooLarge'

/** Why an edit to the quantity field was refused. */
export type QuantityProblem = 'negative' | 'fraction' | 'characters' | 'zero' | 'tooLarge'

/** What a field holds after an edit, and the reason if the edit was refused. */
export interface FieldEdit<Problem extends string> {
  value: string
  problem: Problem | null
}

const refuse = <Problem extends string>(previous: string, problem: Problem) => ({ value: previous, problem })
const accept = (value: string) => ({ value, problem: null })

// Amounts written with thousands separators, as a pasted price may be.
const GROUPED = {
  '.': { local: /^\d{1,3}(,\d{3})+(\.\d*)?$/, foreign: /^\d{1,3}(\.\d{3})+,\d*$/ },
  ',': { local: /^\d{1,3}(\.\d{3})+(,\d*)?$/, foreign: /^\d{1,3}(,\d{3})+\.\d*$/ },
}

/**
 * Decides what the price field holds after an edit. An edit that could not be
 * part of a valid price is refused: the previous text stays and `problem`
 * names the reason.
 *
 * Prices are kept with a "." whatever the device shows. `decimalMark` is the
 * mark the device shows, which settles whether "1,250" is a pasted
 * one thousand two hundred and fifty or a third decimal being typed.
 */
export function editPrice(previous: string, typed: string, decimalMark: DecimalMark = '.'): FieldEdit<PriceProblem> {
  // A pasted "৳ 1,250.50" loses its currency sign and spaces.
  let text = toAsciiDigits(typed).replace(/[\s\p{Sc}]/gu, '')

  if (/[-−]/.test(text)) return refuse(previous, 'negative')
  if (/[^\d.,]/.test(text)) return refuse(previous, 'characters')

  const groupMark = decimalMark === ',' ? '.' : ','
  if (GROUPED[decimalMark].local.test(text)) text = text.replaceAll(groupMark, '')
  else if (GROUPED[decimalMark].foreign.test(text)) text = text.replaceAll(decimalMark, '')

  // Whichever mark is left is the decimal one: keypads differ on which they offer.
  const [whole, fraction, ...extra] = text.replaceAll(',', '.').split('.')
  if (extra.length > 0) return refuse(previous, 'characters')

  const digits = whole.replace(/^0+(?=\d)/, '')
  if (digits.length > MAX_PRICE_DIGITS) return refuse(previous, 'tooLarge')
  if (fraction === undefined) return accept(digits)
  if (fraction.length > PRICE_DECIMALS) return refuse(previous, 'decimals')
  return accept(`${digits || '0'}.${fraction}`)
}

/** The quantity counterpart of `editPrice`: whole numbers from 1 to MAX_QUANTITY. */
export function editQuantity(previous: string, typed: string): FieldEdit<QuantityProblem> {
  const text = toAsciiDigits(typed).replace(/\s/g, '')

  if (/[-−]/.test(text)) return refuse(previous, 'negative')
  if (/^[\d.,]*[.,][\d.,]*$/.test(text)) return refuse(previous, 'fraction')
  if (/\D/.test(text)) return refuse(previous, 'characters')

  const digits = text.replace(/^0+/, '')
  if (text !== '' && digits === '') return refuse(previous, 'zero')
  if (digits.length > String(MAX_QUANTITY).length) return refuse(previous, 'tooLarge')
  return accept(digits)
}

/** A typed price in paisa: "12.5" becomes 1250. Empty text counts as 0. */
export function toPaisa(price: string): number {
  const [taka, paisa = ''] = price.split('.')
  return Number(taka + paisa.padEnd(PRICE_DECIMALS, '0'))
}

/** A percentage of an amount, rounded half up to a whole paisa. */
export function percentOf(amount: number, percent: number): number {
  const scaled = amount * percent
  const remainder = scaled % 100
  return (scaled - remainder) / 100 + (remainder >= 50 ? 1 : 0)
}

/** What a medicine's figures are worked out from: its price and quantity as typed, and its percentage off. */
export interface LineInput {
  price: string
  quantity: string
  discount: number
}

/** The figures for one medicine. Amounts are in paisa. */
export interface Line {
  unitPrice: number
  quantity: number
  subtotal: number
  discountPercent: number
  discount: number
  total: number
  isPriced: boolean
}

/** Every figure shown for one medicine, in paisa. */
export function calculateLine(medicine: LineInput): Line {
  const unitPrice = toPaisa(medicine.price)
  const quantity = Number(medicine.quantity)
  const subtotal = unitPrice * quantity
  const discount = percentOf(subtotal, medicine.discount)

  return {
    unitPrice,
    quantity,
    subtotal,
    discountPercent: medicine.discount,
    discount,
    total: subtotal - discount,
    isPriced: subtotal > 0,
  }
}

/** The whole bill's figures, in paisa. */
export type Totals = Pick<Line, 'subtotal' | 'discount' | 'total'>

/**
 * Adds the lines up. Each line was discounted and rounded on its own, so the
 * three totals always agree with the lines above them.
 */
export function calculateTotals(lines: Line[]): Totals {
  const totals = { subtotal: 0, discount: 0, total: 0 }
  for (const line of lines) {
    totals.subtotal += line.subtotal
    totals.discount += line.discount
    totals.total += line.total
  }
  return totals
}
