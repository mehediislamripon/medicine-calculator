import { Eraser, Plus } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useReducer, useRef } from 'react'
import { flushSync } from 'react-dom'
import { billReducer, createBill, isPristine, isUntouched } from './bill.ts'
import type { BillAction } from './bill.ts'
import { Credit } from './components/Credit.tsx'
import { CapsuleMark } from './components/Icons.tsx'
import { MedicineRow } from './components/MedicineRow.tsx'
import { Summary } from './components/Summary.tsx'
import { UndoNotice } from './components/UndoNotice.tsx'
import { createMoney } from './lib/currency.ts'
import { calculateLine, calculateTotals } from './lib/money.ts'
import { loadSaved, save } from './lib/storage.ts'

// How taka amounts are written on this device. That cannot change while the page is open.
const money = createMoney()

/** Picks up where this device left off, or starts a blank bill. */
const loadBill = () => createBill(loadSaved()?.medicines)

export default function App() {
  const [bill, dispatch] = useReducer(billReducer, undefined, loadBill)
  const { medicines, openId, undo } = bill

  const lines = medicines.map((medicine) => calculateLine(medicine))
  const totals = calculateTotals(lines)
  const counted = lines.filter((line) => line.isPriced).length
  // Medicines that were started but have no usable price yet, so the total leaves them out.
  const uncounted = medicines.filter((medicine, index) => !lines[index].isPriced && !isUntouched(medicine)).length
  const nothingToClear = medicines.length === 1 && isPristine(medicines[0])

  // The list survives a reload: phones often drop a background tab while you pay or check a message.
  useEffect(() => {
    save({ medicines })
  }, [medicines])

  const latestBill = useRef(bill)
  useLayoutEffect(() => {
    latestBill.current = bill
  })

  const addButton = useRef<HTMLButtonElement>(null)

  /**
   * Opens a medicine and puts the cursor in its price. The update is flushed
   * so the field exists before the tap or key press is over; phones only raise
   * the keyboard for a focus that happens during one.
   */
  const openAndFocus = useCallback((action: BillAction) => {
    flushSync(() => dispatch(action))
    document.getElementById(`price-${latestBill.current.openId}`)?.focus()
  }, [])

  const advance = useCallback((id: number) => openAndFocus({ type: 'advance', id }), [openAndFocus])

  /**
   * A row's button and its open card's collapse button are one control in two
   * states. Each replaces the other on screen, so focus is handed across.
   */
  const toggle = useCallback((id: number) => {
    flushSync(() => dispatch({ type: 'toggle', id }))
    document.getElementById(`toggle-${id}`)?.focus({ preventScroll: true })
  }, [])

  // What was focused is gone after these two, so focus moves to the next likely step.
  // Without scrolling: removing a medicine should not throw you to the foot of the list.
  const remove = useCallback((id: number) => {
    flushSync(() => dispatch({ type: 'remove', id }))
    addButton.current?.focus({ preventScroll: true })
  }, [])

  function clearAll() {
    flushSync(() => dispatch({ type: 'clear' }))
    addButton.current?.focus({ preventScroll: true })
  }

  return (
    <>
      {/* The space at the end clears the pinned developer credit, with room above it for the undo notice. */}
      <div className="mx-auto max-w-5xl pb-[calc(var(--credit-bar)+5rem)] md:grid md:grid-cols-[minmax(0,1fr)_19rem] md:gap-x-6 md:px-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-x-10 lg:px-8">
        {/* On phones the header shares the cards' 12px edge, so Clear all lines up with the list. */}
        <header className="flex items-center justify-between gap-2 px-3 pt-3 pb-1 md:col-span-2 md:px-0 md:pt-8 md:pb-5">
          {/* A step smaller on the narrowest phones, so the title and the button both fit. */}
          <h1 className="flex min-w-0 items-center gap-2 text-lg font-semibold max-[359px]:text-base">
            <CapsuleMark />
            <span className="truncate">Medicine calculator</span>
          </h1>
          <button
            type="button"
            onClick={clearAll}
            disabled={nothingToClear}
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-control border border-rule bg-paper pr-4 pl-3 font-medium transition-colors hover:bg-field active:bg-rule disabled:opacity-45"
          >
            <Eraser className="shrink-0 text-print-soft" />
            Clear all
          </button>
        </header>

        <Summary totals={totals} counted={counted} uncounted={uncounted} money={money} />

        <main className="px-3 md:col-start-1 md:row-start-2 md:px-0">
          <h2 className="sr-only">Medicines</h2>
          <ol role="list" className="divide-y divide-rule overflow-clip rounded-2xl border border-rule bg-paper">
            {medicines.map((medicine, index) => (
              <MedicineRow
                key={medicine.id}
                medicine={medicine}
                index={index}
                isOpen={medicine.id === openId}
                canRemove={medicines.length > 1 || !isUntouched(medicine)}
                money={money}
                dispatch={dispatch}
                onToggle={toggle}
                onAdvance={advance}
                onRemove={remove}
              />
            ))}
          </ol>

          <button
            ref={addButton}
            type="button"
            onClick={() => openAndFocus({ type: 'add' })}
            className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-control bg-ink text-lg font-medium text-paper transition-opacity hover:opacity-90 active:opacity-80"
          >
            <Plus className="shrink-0" />
            Add medicine
          </button>
        </main>
      </div>

      <Credit />
      <UndoNotice undo={undo} dispatch={dispatch} />
    </>
  )
}
