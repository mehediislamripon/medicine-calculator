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

function toAsciiDigits(text) {
  return text.replace(/\p{Nd}/gu, (digit) => {
    const code = digit.codePointAt(0)
    const zero = NATIVE_ZEROS.find((start) => code >= start && code < start + 10)
    return zero === undefined ? digit : String(code - zero)
  })
}

const refuse = (previous, problem) => ({ value: previous, problem })
const accept = (value) => ({ value, problem: null })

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
export function editPrice(previous, typed, decimalMark = '.') {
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
export function editQuantity(previous, typed) {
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
export function toPaisa(price) {
  const [taka, paisa = ''] = price.split('.')
  return Number(taka + paisa.padEnd(PRICE_DECIMALS, '0'))
}

/** A percentage of an amount, rounded half up to a whole paisa. */
export function percentOf(amount, percent) {
  const scaled = amount * percent
  const remainder = scaled % 100
  return (scaled - remainder) / 100 + (remainder >= 50 ? 1 : 0)
}

/** Every figure shown for one medicine, in paisa. */
export function calculateLine(medicine) {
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

/**
 * Adds the lines up. Each line was discounted and rounded on its own, so the
 * three totals always agree with the lines above them.
 */
export function calculateTotals(lines) {
  const totals = { subtotal: 0, discount: 0, total: 0 }
  for (const line of lines) {
    totals.subtotal += line.subtotal
    totals.discount += line.discount
    totals.total += line.total
  }
  return totals
}
