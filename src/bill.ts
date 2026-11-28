import { DISCOUNT_OPTIONS, editPrice, editQuantity } from './lib/money.ts'

export const NAME_LIMIT = 40

/** One medicine on the bill, with each field as it stands in the form. */
export interface Medicine {
  /** Unique within the bill. */
  id: number
  name: string
  /** Taka, with up to two decimals after a "." whatever mark the device shows. Empty until a price is typed. */
  price: string
  /** A whole number from 1. Empty only while it is being retyped. */
  quantity: string
  /** Percent off, one of DISCOUNT_OPTIONS. */
  discount: number
}

const blankMedicine = (id: number, discount = 0): Medicine => ({ id, name: '', price: '', quantity: '1', discount })

/** True until a medicine has been given a name or a price. */
export const isUntouched = (medicine: Medicine) => medicine.name === '' && medicine.price === ''

/** True while a medicine is exactly as a new one starts out. */
export const isPristine = (medicine: Medicine) =>
  isUntouched(medicine) && medicine.quantity === '1' && medicine.discount === 0

export const medicineLabel = (medicine: Medicine, index: number) => medicine.name.trim() || `Medicine ${index + 1}`

/** A medicine as it comes back from storage: any field may be missing, or hold anything. */
type SavedMedicine = { [Field in keyof Medicine]?: unknown }

/** Rebuilds the list from saved data, keeping only values the fields would accept. */
function restoreMedicines(saved: unknown): Medicine[] {
  if (!Array.isArray(saved)) return []
  return saved
    .filter((entry: unknown): entry is SavedMedicine => typeof entry === 'object' && entry !== null)
    .map((entry, index) => ({
      id: index + 1,
      name: typeof entry.name === 'string' ? entry.name.slice(0, NAME_LIMIT) : '',
      price: editPrice('', String(entry.price ?? '')).value,
      quantity: editQuantity('1', String(entry.quantity ?? '')).value || '1',
      discount: typeof entry.discount === 'number' && DISCOUNT_OPTIONS.includes(entry.discount) ? entry.discount : 0,
    }))
}

/** The list as it was before a removal or clear, kept so it can be put back. */
export interface Snapshot {
  medicines: Medicine[]
  openId: number | null
  /** What happened, for the undo notice to say: "Removed Napa". */
  message: string
}

export interface Bill {
  medicines: Medicine[]
  /** The medicine whose card is open, or null when every card is collapsed. */
  openId: number | null
  /** The id the next new medicine gets. Ids are never handed out twice, even across an undo. */
  nextId: number
  /** What the last removal or clear took away, while it can still be put back. */
  undo: Snapshot | null
}

export function createBill(savedMedicines?: unknown): Bill {
  const medicines = restoreMedicines(savedMedicines)
  if (medicines.length === 0) medicines.push(blankMedicine(1))
  const startsEmpty = medicines.length === 1 && isUntouched(medicines[0])

  return {
    medicines,
    // A saved list reopens collapsed, as an overview; an empty one is ready to type into.
    openId: startsEmpty ? medicines[0].id : null,
    nextId: medicines.length + 1,
    undo: null,
  }
}

/** A quantity left empty mid-edit goes back to 1 once its card is left. */
const settle = (medicines: Medicine[]) =>
  medicines.map((medicine) => (medicine.quantity === '' ? { ...medicine, quantity: '1' } : medicine))

/** Opens a blank medicine at the end of the list, reusing the last one if it is still untouched. */
function openBlank(state: Bill): Bill {
  const medicines = settle(state.medicines)
  const last = medicines.at(-1)
  if (last && isUntouched(last)) return { ...state, medicines, openId: last.id, undo: null }

  // A new medicine starts on the previous one's discount, since a pharmacy
  // usually gives the same rate on most items. It is still its own setting.
  const added = blankMedicine(state.nextId, last?.discount)
  return {
    ...state,
    medicines: [...medicines, added],
    openId: added.id,
    nextId: state.nextId + 1,
    undo: null,
  }
}

function startOver(state: Bill, undo: Snapshot): Bill {
  const fresh = blankMedicine(state.nextId)
  return { medicines: [fresh], openId: fresh.id, nextId: state.nextId + 1, undo }
}

const snapshot = (state: Bill, message: string): Snapshot => ({
  medicines: state.medicines,
  openId: state.openId,
  message,
})

/** A change to some of a medicine's fields. Its id stays as it is. */
export type MedicineChanges = Partial<Omit<Medicine, 'id'>>

/** Everything that can happen to a bill. */
export type BillAction =
  | { type: 'edit'; id: number; changes: MedicineChanges }
  | { type: 'toggle'; id: number }
  | { type: 'add' }
  | { type: 'advance'; id: number }
  | { type: 'remove'; id: number }
  | { type: 'clear' }
  | { type: 'undo' }
  | { type: 'dismissUndo' }

export function billReducer(state: Bill, action: BillAction): Bill {
  switch (action.type) {
    case 'edit':
      return {
        ...state,
        undo: null,
        medicines: state.medicines.map((medicine) =>
          medicine.id === action.id ? { ...medicine, ...action.changes } : medicine,
        ),
      }

    case 'toggle':
      return {
        ...state,
        medicines: settle(state.medicines),
        openId: state.openId === action.id ? null : action.id,
      }

    case 'add':
      return openBlank(state)

    // Moves on from one medicine to the next, adding one after the last.
    case 'advance': {
      const index = state.medicines.findIndex((medicine) => medicine.id === action.id)
      const following = state.medicines[index + 1]
      if (!following) return openBlank(state)
      return { ...state, medicines: settle(state.medicines), openId: following.id }
    }

    case 'remove': {
      const index = state.medicines.findIndex((medicine) => medicine.id === action.id)
      if (index === -1) return state
      const undo = snapshot(state, `Removed ${medicineLabel(state.medicines[index], index)}`)
      const medicines = state.medicines.filter((medicine) => medicine.id !== action.id)
      if (medicines.length === 0) return startOver(state, undo)
      return {
        ...state,
        medicines,
        openId: state.openId === action.id ? null : state.openId,
        undo,
      }
    }

    case 'clear': {
      const entered = state.medicines.filter((medicine) => !isUntouched(medicine)).length
      const message = entered > 1 ? `Cleared ${entered} medicines` : 'Cleared the list'
      return startOver(state, snapshot(state, message))
    }

    case 'undo':
      if (!state.undo) return state
      return { ...state, medicines: state.undo.medicines, openId: state.undo.openId, undo: null }

    case 'dismissUndo':
      return state.undo ? { ...state, undo: null } : state

    default:
      return state
  }
}
