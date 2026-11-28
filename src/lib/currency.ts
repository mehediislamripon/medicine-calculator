import type { DecimalMark } from './money.ts'

// The calculator works in Bangladeshi taka only.
const CURRENCY = 'BDT'
const PAISA_PER_TAKA = 100

/** How taka amounts are written on this device. */
export interface Money {
  symbol: string
  /** Whether the sign comes before the amount, as in "৳12.50", or after it, as in "12,50 ৳". */
  symbolLeads: boolean
  /** "," where the device writes 12,50 and "." where it writes 12.50. */
  decimalMark: DecimalMark
  format: (paisa: number) => string
  /** An amount taken off the bill: "−৳36.00", or a plain zero when nothing comes off. */
  formatDeduction: (paisa: number) => string
}

/**
 * How taka amounts are written on this device: the ৳ sign, and a formatter for
 * amounts held in paisa. Grouping, the decimal mark and the sign's position
 * follow the device's locale; digits stay 0-9 to match what is typed into the
 * fields.
 */
export function createMoney(locale?: string): Money {
  const formatter = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: CURRENCY,
    currencyDisplay: 'narrowSymbol',
    numberingSystem: 'latn',
  })
  const format = (paisa: number) => formatter.format(paisa / PAISA_PER_TAKA)

  const parts = formatter.formatToParts(0)
  const signAt = parts.findIndex((part) => part.type === 'currency')
  const decimalMark = parts.find((part) => part.type === 'decimal')?.value

  return {
    symbol: parts[signAt]?.value ?? CURRENCY,
    symbolLeads: signAt < parts.findIndex((part) => part.type === 'integer'),
    decimalMark: decimalMark === ',' ? ',' : '.',
    format,
    formatDeduction: (paisa) => (paisa > 0 ? `−${format(paisa)}` : format(0)),
  }
}
