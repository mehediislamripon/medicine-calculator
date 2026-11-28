import type { ReactNode } from 'react'

interface BillLineProps {
  label: ReactNode
  note?: ReactNode
  strong?: boolean
  children: ReactNode
}

/**
 * One row of a bill: a label on the left, an amount on the right, and a dotted
 * leader between them for the eye to follow. Goes inside a <dl>.
 */
export function BillLine({ label, note, strong = false, children }: BillLineProps) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-2">
      <dt className="flex min-w-0 flex-1 items-baseline gap-2 after:min-w-4 after:flex-1 after:-translate-y-1 after:border-b-2 after:border-dotted after:border-rule">
        {label}
      </dt>
      <dd className={`tabular-nums ${strong ? 'text-xl font-bold' : 'font-semibold'}`}>{children}</dd>
      {note && <dd className="basis-full text-sm text-ink-soft tabular-nums">{note}</dd>}
    </div>
  )
}
