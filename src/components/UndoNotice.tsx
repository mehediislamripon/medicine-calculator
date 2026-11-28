import { Undo2 } from 'lucide-react'
import { useEffect } from 'react'
import type { Dispatch } from 'react'
import type { BillAction, Snapshot } from '../bill.ts'

const VISIBLE_FOR_MS = 7000

interface UndoNoticeProps {
  undo: Snapshot | null
  dispatch: Dispatch<BillAction>
}

/** Shown briefly after a medicine is removed or the list is cleared, in case it was a slip of the thumb. */
export function UndoNotice({ undo, dispatch }: UndoNoticeProps) {
  useEffect(() => {
    if (!undo) return
    const timer = setTimeout(() => dispatch({ type: 'dismissUndo' }), VISIBLE_FOR_MS)
    return () => clearTimeout(timer)
  }, [undo, dispatch])

  return (
    // The live region stays mounted so screen readers announce the notice when it appears.
    // It floats just above the developer credit pinned to the foot of the screen.
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-(--credit-bar) z-30 flex justify-center p-4"
    >
      {undo && (
        // Printed in reverse: the page's text colour as the surface. The 16px corner less the 6px
        // padding leaves the button the 10px corner every other control has.
        <div className="pointer-events-auto flex items-center gap-1 rounded-2xl bg-print py-1.5 pr-1.5 pl-5 text-paper shadow-lg motion-safe:animate-rise">
          <span>{undo.message}</span>
          <button
            type="button"
            onClick={() => dispatch({ type: 'undo' })}
            className="inline-flex h-11 items-center gap-2 rounded-control pr-4 pl-3 font-medium outline-paper transition-colors hover:bg-paper/15 active:bg-paper/25"
          >
            <Undo2 className="shrink-0" />
            Undo
          </button>
        </div>
      )}
    </div>
  )
}
