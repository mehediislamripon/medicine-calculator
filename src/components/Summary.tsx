import { CircleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Money } from '../lib/currency.ts'
import type { Totals } from '../lib/money.ts'

function countLabel(counted: number, uncounted: number) {
  if (uncounted > 0) return `${counted} of ${counted + uncounted} priced`
  if (counted === 0) return 'Nothing priced yet'
  return counted === 1 ? '1 medicine' : `${counted} medicines`
}

/** The amount to pay is set as large as its length allows, so it never spills out of the slab. */
function heroSize(amount: string) {
  if (amount.length <= 9) return 'text-[2.5rem] md:text-6xl'
  if (amount.length <= 12) return 'text-3xl md:text-5xl'
  if (amount.length <= 15) return 'text-2xl md:text-4xl'
  return 'text-xl md:text-3xl'
}

function TotalLine({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="flex items-baseline gap-2">
      {/* On wide screens the label gets the same dotted leader as the bill lines. */}
      <dt className="md:flex md:flex-1 md:items-baseline md:gap-2 md:after:min-w-4 md:after:flex-1 md:after:-translate-y-1 md:after:border-b-2 md:after:border-dotted md:after:border-on-highlight/40">
        {label}
      </dt>
      <dd className="font-medium tabular-nums">{children}</dd>
    </div>
  )
}

interface SummaryProps {
  totals: Totals
  /** Medicines with a price, which the total adds up. */
  counted: number
  /** Medicines that were started but have no usable price yet, so the total leaves them out. */
  uncounted: number
  money: Money
}

/**
 * The calculator's display: what the whole bill comes to. It stays pinned to
 * the top of a phone screen (clear of the keyboard) and to the side on wider ones.
 */
export function Summary({ totals, counted, uncounted, money }: SummaryProps) {
  const toPay = money.format(totals.total)

  return (
    <section
      aria-labelledby="to-pay"
      className="sticky top-0 z-20 bg-desk px-3 pb-3 pt-2 md:top-6 md:col-start-2 md:row-start-2 md:self-start md:bg-transparent md:p-0"
    >
      <div className="rounded-2xl bg-highlight px-4 py-3 text-on-highlight selection:bg-on-highlight selection:text-highlight md:p-6">
        <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1 md:block">
          <div className="md:flex md:items-baseline md:justify-between md:gap-3">
            <h2 id="to-pay" className="text-lg leading-tight font-medium">
              To pay
            </h2>
            <p className="flex items-center gap-2 text-sm leading-tight">
              {/* Flags a total that leaves out a medicine still waiting for its price. */}
              {uncounted > 0 && <CircleAlert className="shrink-0" />}
              {countLabel(counted, uncounted)}
            </p>
          </div>
          {/* The one figure written in ballpoint on the highlighter; the labels around it are the printed form. */}
          <output
            className={`ml-auto block leading-none font-semibold text-ink-on-highlight tabular-nums md:mt-3 ${heroSize(toPay)}`}
          >
            <span className="sr-only">To pay </span>
            {toPay}
          </output>
        </div>

        <dl className="mt-3 flex flex-wrap justify-between gap-x-4 gap-y-0.5 border-t border-on-highlight/25 pt-2 text-sm md:mt-5 md:block md:space-y-1.5 md:pt-4 md:text-base">
          <TotalLine label="Before discount">{money.format(totals.subtotal)}</TotalLine>
          <TotalLine label="Discount">{money.formatDeduction(totals.discount)}</TotalLine>
        </dl>
      </div>
    </section>
  )
}
