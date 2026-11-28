import { ChevronDown, CircleAlert, Minus, Plus, Trash2 } from 'lucide-react'
import { memo, useLayoutEffect, useRef, useState } from 'react'
import type { ChangeEvent, ComponentProps, Dispatch, FocusEvent, KeyboardEvent, ReactNode } from 'react'
import { isUntouched, medicineLabel, NAME_LIMIT } from '../bill.ts'
import type { BillAction, Medicine, MedicineChanges } from '../bill.ts'
import type { Money } from '../lib/currency.ts'
import {
  calculateLine,
  DISCOUNT_OPTIONS,
  editPrice,
  editQuantity,
  MAX_PRICE_DIGITS,
  MAX_QUANTITY,
} from '../lib/money.ts'
import type { DecimalMark, Line, PriceProblem, QuantityProblem } from '../lib/money.ts'
import { BillLine } from './BillLine.tsx'

const fieldBox =
  'flex h-14 items-center rounded-control border border-edge bg-field focus-within:border-ink focus-within:ring-3 focus-within:ring-ink/20 has-[[aria-invalid=true]]:border-danger'
const fieldLabel = 'block text-sm text-print-soft'
// Field text is 24px: easy to read at arm's length, and above the 16px below which iOS zooms in on focus.
const fieldText = 'h-full min-w-0 flex-1 bg-transparent text-2xl font-medium text-ink tabular-nums outline-hidden'

// The name, the amount and the chevron keep one column each in every row, open or closed.
const rowColumns = 'grid grid-cols-[minmax(0,1fr)_auto_1.5rem] gap-x-3'

function priceNote(problem: PriceProblem | null, decimalMark: DecimalMark) {
  const mark = decimalMark === ',' ? 'decimal comma' : 'decimal point'
  switch (problem) {
    case 'negative':
      return 'Prices can’t be negative'
    case 'characters':
      return `Use digits and one ${mark} only`
    case 'decimals':
      return 'Prices go to 2 decimal places'
    case 'tooLarge':
      return `Prices can have up to ${MAX_PRICE_DIGITS} digits before the ${mark}`
    default:
      return null
  }
}

const QUANTITY_NOTES: Record<QuantityProblem, string> = {
  negative: 'Quantity can’t be negative',
  fraction: 'Enter a whole number',
  characters: 'Use digits only',
  zero: 'Quantity starts at 1',
  tooLarge: `The highest quantity is ${MAX_QUANTITY.toLocaleString('en')}`,
}

const focusField = (id: string) => document.getElementById(id)?.focus()

/** Selects a field's contents when it gains focus, so typing replaces what was there. */
function selectContents(event: FocusEvent<HTMLInputElement>) {
  const input = event.currentTarget
  const contents = input.value
  input.select()
  // And again a frame later: a tap places the caret after the focus event, which undoes the
  // selection. Not if typing has already begun, or the first digit would be typed over.
  requestAnimationFrame(() => {
    if (document.activeElement === input && input.value === contents) input.select()
  })
}

/** When an edit is refused React rewrites the field and the caret jumps to the end. Put it back. */
function keepCaret(input: HTMLInputElement, kept: string) {
  const caret = (input.selectionStart ?? 0) - (input.value.length - kept.length)
  const clamped = Math.max(0, Math.min(kept.length, caret))
  queueMicrotask(() => input.setSelectionRange(clamped, clamped))
}

function FieldNote({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} role="status" className="mt-2 flex items-start gap-2 text-sm leading-snug text-danger empty:hidden">
      {children && (
        <>
          {/* 1px down centres the 18px icon on the note's first line. */}
          <CircleAlert className="mt-px shrink-0" />
          {children}
        </>
      )}
    </p>
  )
}

interface StepButtonProps extends ComponentProps<'button'> {
  label: string
  className: string
}

function StepButton({ label, className, children, ...rest }: StepButtonProps) {
  return (
    <button
      type="button"
      // Arrow keys do the same job from the field, so Tab can skip straight past.
      tabIndex={-1}
      aria-label={label}
      // Stops the tap from moving focus, which would open or close the phone's keyboard.
      onMouseDown={(event) => event.preventDefault()}
      className={`grid h-full w-11 shrink-0 place-items-center text-print-soft transition-colors hover:bg-rule/60 active:bg-rule disabled:opacity-35 ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}

interface ClosedMedicineProps {
  id: number
  label: string
  /** False while the label is a stand-in like "Medicine 3", which nobody wrote. */
  named: boolean
  line: Line
  needsPrice: boolean
  money: Money
  onToggle: (id: number) => void
}

/**
 * A collapsed medicine: one tappable row that sums the entry up. Both of its
 * lines have a fixed height, so a row is as tall with a discount as without.
 */
function ClosedMedicine({ id, label, named, line, needsPrice, money, onToggle }: ClosedMedicineProps) {
  return (
    <button
      id={`toggle-${id}`}
      type="button"
      aria-expanded="false"
      onClick={() => onToggle(id)}
      className={`${rowColumns} w-full px-4 py-3 text-left -outline-offset-2 transition-colors hover:bg-field active:bg-rule/60`}
    >
      <span className="min-w-0">
        <span className={`block truncate text-lg leading-7 font-medium ${named ? 'text-ink' : 'text-print-soft'}`}>
          {label}
        </span>
        {line.isPriced ? (
          <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 leading-6 text-print-soft tabular-nums">
            <span>
              {money.format(line.unitPrice)} × {line.quantity}
            </span>
            {line.discountPercent > 0 ? (
              <span className="rounded-sm bg-marker px-1.5 font-medium text-on-marker">
                {line.discountPercent}% off
              </span>
            ) : (
              <span>No discount</span>
            )}
          </span>
        ) : needsPrice ? (
          // Started but not priced, so the total is leaving it out: the same flag the total shows.
          <span className="mt-1 flex items-center gap-2 leading-6 text-danger">
            <CircleAlert className="shrink-0" />
            No price yet
          </span>
        ) : (
          <span className="mt-1 block leading-6 text-print-soft">No price yet</span>
        )}
      </span>

      {line.isPriced && (
        <span className="text-right tabular-nums">
          <span className="block text-xl leading-7 font-medium text-ink">
            <span className="sr-only">After discount </span>
            {money.format(line.total)}
          </span>
          {line.discount > 0 && (
            <span className="mt-1 block leading-6 text-print-faint line-through">
              <span className="sr-only">Before discount </span>
              {money.format(line.subtotal)}
            </span>
          )}
        </span>
      )}

      <span className="col-start-3 grid h-7 place-items-center text-print-faint">
        <ChevronDown />
      </span>
    </button>
  )
}

interface OpenMedicineProps {
  medicine: Medicine
  index: number
  label: string
  line: Line
  canRemove: boolean
  money: Money
  dispatch: Dispatch<BillAction>
  onToggle: (id: number) => void
  onAdvance: (id: number) => void
  onRemove: (id: number) => void
}

/** The medicine being worked on: its fields, and the sum they produce. */
function OpenMedicine({
  medicine,
  index,
  label,
  line,
  canRemove,
  money,
  dispatch,
  onToggle,
  onAdvance,
  onRemove,
}: OpenMedicineProps) {
  const { id } = medicine
  const card = useRef<HTMLDivElement>(null)
  const [priceProblem, setPriceProblem] = useState<PriceProblem | null>(null)
  const [priceFocused, setPriceFocused] = useState(false)
  const [quantityProblem, setQuantityProblem] = useState<QuantityProblem | null>(null)

  // Opening a medicine closes the one that was open, which shifts the page. Keep this one in view.
  useLayoutEffect(() => {
    card.current?.scrollIntoView({ block: 'nearest' })
  }, [])

  const edit = (changes: MedicineChanges) => dispatch({ type: 'edit', id, changes })
  const hasPrice = line.unitPrice > 0
  // A zero price is only called out once the field is left, not while "0.50" is being typed.
  const priceIsZero = medicine.price !== '' && !hasPrice && !priceFocused
  const priceMessage =
    priceNote(priceProblem, money.decimalMark) ?? (priceIsZero ? 'Enter a price above 0' : null)
  // Prices are stored with a "."; the field shows the decimal mark this device uses.
  const asTyped = (price: string) => price.replace('.', money.decimalMark)
  const shownPrice = asTyped(medicine.price)

  function changePrice(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target
    const { value, problem } = editPrice(medicine.price, input.value, money.decimalMark)
    setPriceProblem(problem)
    if (value !== medicine.price) edit({ price: value })
    else if (input.value !== shownPrice) keepCaret(input, shownPrice)
  }

  function leavePrice() {
    setPriceFocused(false)
    setPriceProblem(null)
    if (medicine.price.endsWith('.')) edit({ price: medicine.price.slice(0, -1) })
  }

  function changeQuantity(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target
    const { value, problem } = editQuantity(medicine.quantity, input.value)
    setQuantityProblem(problem)
    if (value !== medicine.quantity) edit({ quantity: value })
    else if (input.value !== value) keepCaret(input, value)
  }

  function leaveQuantity() {
    setQuantityProblem(null)
    if (medicine.quantity === '') edit({ quantity: '1' })
  }

  function stepQuantity(change: number) {
    setQuantityProblem(null)
    edit({ quantity: String(Math.min(MAX_QUANTITY, Math.max(1, line.quantity + change))) })
  }

  function nameKeys(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
      event.preventDefault()
      focusField(`price-${id}`)
    }
  }

  function priceKeys(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault()
      focusField(`quantity-${id}`)
    }
  }

  function quantityKeys(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault()
      stepQuantity(event.key === 'ArrowUp' ? 1 : -1)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      // With a price in place, Enter moves on to the next medicine. Without one, it goes back for it.
      if (hasPrice) onAdvance(id)
      else focusField(`price-${id}`)
    }
  }

  const currencySign = (
    <span aria-hidden="true" className="text-2xl text-print-soft">
      {money.symbol}
    </span>
  )

  return (
    // On phones the top margin is the height of the pinned total, so an opened card lands just under it.
    // The 4px on top keeps the name where it sat while the row was closed.
    <div ref={card} className="scroll-mt-32 scroll-mb-2 px-4 pt-1 pb-3 motion-safe:animate-settle md:scroll-mt-6">
      <div className={`${rowColumns} items-center`}>
        {/* First in the markup so Tab runs name → price → quantity → discount; shown last. */}
        <button
          id={`toggle-${id}`}
          type="button"
          aria-expanded="true"
          aria-label={`Collapse ${label}`}
          onClick={() => onToggle(id)}
          // A 44px target centred on the 24px chevron column the closed rows use.
          className="col-start-3 row-start-1 -mx-2.5 grid size-11 place-items-center rounded-control text-print-faint transition-colors hover:bg-field active:bg-rule"
        >
          <ChevronDown className="rotate-180" />
        </button>
        <input
          id={`name-${id}`}
          type="text"
          value={medicine.name}
          maxLength={NAME_LIMIT}
          placeholder="Name (optional)"
          aria-label={`Name of medicine ${index + 1} (optional)`}
          autoComplete="off"
          autoCapitalize="words"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="next"
          onChange={(event) => edit({ name: event.target.value })}
          onBlur={() => medicine.name !== medicine.name.trim() && edit({ name: medicine.name.trim() })}
          onKeyDown={nameKeys}
          className="col-start-1 row-start-1 h-11 min-w-0 border-b border-dashed border-edge bg-transparent text-lg font-medium text-ink outline-hidden placeholder:font-normal placeholder:text-print-faint focus:border-solid focus:border-ink focus:shadow-[0_1px_0_0_var(--color-ink)]"
        />
        <span aria-hidden="true" className="col-start-2 row-start-1 text-xl font-medium text-ink tabular-nums">
          {hasPrice && money.format(line.total)}
        </span>
      </div>

      <div className="mt-3">
        <label htmlFor={`price-${id}`} className={fieldLabel}>
          Price per unit
        </label>
        <div className={`${fieldBox} mt-1 gap-2 px-3.5`}>
          {money.symbolLeads && currencySign}
          <input
            id={`price-${id}`}
            type="text"
            inputMode="decimal"
            enterKeyHint="next"
            autoComplete="off"
            value={shownPrice}
            placeholder={asTyped('0.00')}
            aria-invalid={priceIsZero}
            aria-describedby={`price-note-${id}`}
            onChange={changePrice}
            onFocus={(event) => {
              setPriceFocused(true)
              selectContents(event)
            }}
            onBlur={leavePrice}
            onKeyDown={priceKeys}
            className={`${fieldText} placeholder:font-normal placeholder:text-print-faint`}
          />
          {!money.symbolLeads && currencySign}
        </div>
        <FieldNote id={`price-note-${id}`}>{priceMessage}</FieldNote>
      </div>

      <div className="mt-3 grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-3">
        <div>
          <label htmlFor={`quantity-${id}`} className={fieldLabel}>
            Quantity
          </label>
          <div className={`${fieldBox} mt-1`}>
            <StepButton
              label="Decrease quantity"
              disabled={line.quantity <= 1}
              onClick={() => stepQuantity(-1)}
              className="rounded-l-[inherit]"
            >
              <Minus />
            </StepButton>
            <input
              id={`quantity-${id}`}
              type="text"
              inputMode="numeric"
              enterKeyHint="go"
              autoComplete="off"
              value={medicine.quantity}
              aria-describedby={`quantity-note-${id}`}
              onChange={changeQuantity}
              onFocus={selectContents}
              onBlur={leaveQuantity}
              onKeyDown={quantityKeys}
              className={`${fieldText} text-center`}
            />
            <StepButton
              label="Increase quantity"
              disabled={line.quantity >= MAX_QUANTITY}
              onClick={() => stepQuantity(1)}
              className="rounded-r-[inherit]"
            >
              <Plus />
            </StepButton>
          </div>
        </div>

        <div>
          <label htmlFor={`discount-${id}`} className={fieldLabel}>
            Discount
          </label>
          <div className={`${fieldBox} relative mt-1`}>
            <select
              id={`discount-${id}`}
              value={medicine.discount}
              onChange={(event) => edit({ discount: Number(event.target.value) })}
              className={`${fieldText} w-full appearance-none rounded-[inherit] pr-10 pl-3.5`}
            >
              {DISCOUNT_OPTIONS.map((percent) => (
                <option key={percent} value={percent} className="bg-paper text-base font-normal text-print">
                  {percent}%
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 text-print-faint" />
          </div>
        </div>
      </div>
      <FieldNote id={`quantity-note-${id}`}>{quantityProblem && QUANTITY_NOTES[quantityProblem]}</FieldNote>

      {hasPrice ? (
        <dl className="mt-4 space-y-2 border-t border-rule pt-3">
          <BillLine label="Before discount" note={`${money.format(line.unitPrice)} × ${line.quantity}`}>
            {money.format(line.subtotal)}
          </BillLine>
          <BillLine label={`Discount ${line.discountPercent}%`}>{money.formatDeduction(line.discount)}</BillLine>
          <BillLine label="After discount" strong>
            {money.format(line.total)}
          </BillLine>
        </dl>
      ) : (
        <p className="mt-4 border-t border-rule pt-3 text-print-soft">Enter a price to see this medicine’s total</p>
      )}

      {canRemove && (
        <button
          type="button"
          onClick={() => onRemove(id)}
          className="mt-1 -ml-2.5 inline-flex h-11 items-center gap-2 rounded-control px-2.5 font-medium text-danger transition-colors hover:bg-danger/10 active:bg-danger/20"
        >
          <Trash2 className="shrink-0" />
          Remove
        </button>
      )}
    </div>
  )
}

interface MedicineRowProps {
  medicine: Medicine
  index: number
  isOpen: boolean
  canRemove: boolean
  money: Money
  dispatch: Dispatch<BillAction>
  onToggle: (id: number) => void
  onAdvance: (id: number) => void
  onRemove: (id: number) => void
}

/** One medicine in the list. Only the one being worked on is open; the rest stay as summary rows. */
export const MedicineRow = memo(function MedicineRow({
  medicine,
  index,
  isOpen,
  canRemove,
  money,
  dispatch,
  onToggle,
  onAdvance,
  onRemove,
}: MedicineRowProps) {
  const line = calculateLine(medicine)
  const label = medicineLabel(medicine, index)

  return (
    <li>
      {isOpen ? (
        <OpenMedicine
          medicine={medicine}
          index={index}
          label={label}
          line={line}
          canRemove={canRemove}
          money={money}
          dispatch={dispatch}
          onToggle={onToggle}
          onAdvance={onAdvance}
          onRemove={onRemove}
        />
      ) : (
        <ClosedMedicine
          id={medicine.id}
          label={label}
          named={medicine.name.trim() !== ''}
          line={line}
          needsPrice={!line.isPriced && !isUntouched(medicine)}
          money={money}
          onToggle={onToggle}
        />
      )}
    </li>
  )
})
