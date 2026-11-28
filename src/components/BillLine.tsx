import type { ReactNode } from 'react'

interface BillLineProps {
  label: ReactNode
  note?: ReactNode
  strong?: boolean
  children: ReactNode
}

// Drawn after the label, so it stretches to meet the amount.
const leader =
  'after:min-w-4 after:flex-1 after:-translate-y-1 after:border-b-2 after:border-dotted after:border-edge/50'

/**
 * One row of a bill: a label on the left, an amount on the right, and a dotted
 * leader between them for the eye to follow. Goes inside a <dl>. The strong row
 * is the amount to pay, so its figure is written in ink like the other entries.
 */
export function BillLine({ label, note, strong = false, children }: BillLineProps) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-2">
      <dt className={`flex min-w-0 flex-1 items-baseline gap-2 ${leader} ${strong ? 'text-print' : 'text-print-soft'}`}>
        {label}
      </dt>
      <dd className={`font-medium tabular-nums ${strong ? 'text-xl text-ink' : 'text-print'}`}>{children}</dd>
      {note && <dd className="basis-full text-sm text-print-faint tabular-nums">{note}</dd>}
    </div>
  )
}
