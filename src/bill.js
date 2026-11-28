import { DISCOUNT_OPTIONS, editPrice, editQuantity } from './lib/money.js'

export const NAME_LIMIT = 40

const blankMedicine = (id, discount = 0) => ({ id, name: '', price: '', quantity: '1', discount })

/** True until a medicine has been given a name or a price. */
export const isUntouched = (medicine) => medicine.name === '' && medicine.price === ''

/** True while a medicine is exactly as a new one starts out. */
export const isPristine = (medicine) =>
  isUntouched(medicine) && medicine.quantity === '1' && medicine.discount === 0

export const medicineLabel = (medicine, index) => medicine.name.trim() || `Medicine ${index + 1}`

/** Rebuilds the list from saved data, keeping only values the fields would accept. */
function restoreMedicines(saved) {
  if (!Array.isArray(saved)) return []
  return saved
    .filter((entry) => entry && typeof entry === 'object')
    .map((entry, index) => ({
      id: index + 1,
      name: typeof entry.name === 'string' ? entry.name.slice(0, NAME_LIMIT) : '',
      price: editPrice('', String(entry.price ?? '')).value,
      quantity: editQuantity('1', String(entry.quantity ?? '')).value || '1',
      discount: DISCOUNT_OPTIONS.includes(entry.discount) ? entry.discount : 0,
    }))
}

export function createBill(savedMedicines) {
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
const settle = (medicines) =>
  medicines.map((medicine) => (medicine.quantity === '' ? { ...medicine, quantity: '1' } : medicine))

/** Opens a blank medicine at the end of the list, reusing the last one if it is still untouched. */
function openBlank(state) {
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

function startOver(state, undo) {
  const fresh = blankMedicine(state.nextId)
  return { medicines: [fresh], openId: fresh.id, nextId: state.nextId + 1, undo }
}

const snapshot = (state, message) => ({ medicines: state.medicines, openId: state.openId, message })

export function billReducer(state, action) {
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
