import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { billReducer, createBill, isPristine } from './bill.ts'
import type { BillAction, MedicineChanges } from './bill.ts'

/** Runs a list of actions against a fresh, empty bill. */
const play = (...actions: BillAction[]) => actions.reduce(billReducer, createBill())

const edit = (id: number, changes: MedicineChanges): BillAction => ({ type: 'edit', id, changes })

describe('createBill', () => {
  test('starts with one blank medicine, open and ready to type into', () => {
    const bill = createBill()
    assert.equal(bill.medicines.length, 1)
    assert.ok(isPristine(bill.medicines[0]))
    assert.equal(bill.openId, bill.medicines[0].id)
  })

  test('reopens a saved list collapsed', () => {
    const bill = createBill([{ name: 'Napa', price: '12.50', quantity: '2', discount: 5 }])
    assert.deepEqual(bill.medicines, [{ id: 1, name: 'Napa', price: '12.50', quantity: '2', discount: 5 }])
    assert.equal(bill.openId, null)
  })

  test('repairs saved data the fields would never have accepted', () => {
    const bill = createBill([
      { name: 42, price: '-5', quantity: '0', discount: 50 },
      { name: 'x'.repeat(60), price: 'abc', quantity: '2.5', discount: '10' },
      'not a medicine',
      null,
    ])
    assert.deepEqual(bill.medicines, [
      { id: 1, name: '', price: '', quantity: '1', discount: 0 },
      { id: 2, name: 'x'.repeat(40), price: '', quantity: '1', discount: 0 },
    ])
  })

  test('falls back to a blank bill when the saved data is not a list', () => {
    assert.equal(createBill('garbage').medicines.length, 1)
    assert.equal(createBill({ length: 3 }).medicines.length, 1)
  })
})

describe('adding medicines', () => {
  test('gives every medicine its own discount', () => {
    const bill = play(
      edit(1, { price: '120', discount: 10 }),
      { type: 'add' },
      edit(2, { price: '45', discount: 3 }),
    )
    assert.deepEqual(
      bill.medicines.map((medicine) => medicine.discount),
      [10, 3],
    )
  })

  test('starts a new medicine on the previous one’s discount', () => {
    const bill = play(edit(1, { price: '120', discount: 7 }), { type: 'add' })
    assert.equal(bill.medicines.length, 2)
    assert.equal(bill.medicines[1].discount, 7)
    assert.equal(bill.openId, bill.medicines[1].id)
  })

  test('reuses the last medicine instead of stacking up blank ones', () => {
    const bill = play({ type: 'add' }, { type: 'add' })
    assert.equal(bill.medicines.length, 1)
  })

  test('puts an emptied quantity back to 1 when its card is left', () => {
    const bill = play(edit(1, { price: '120', quantity: '' }), { type: 'add' })
    assert.equal(bill.medicines[0].quantity, '1')
  })
})

describe('moving on from a medicine', () => {
  test('adds a new medicine after the last one', () => {
    const bill = play(edit(1, { price: '120' }), { type: 'advance', id: 1 })
    assert.equal(bill.medicines.length, 2)
    assert.equal(bill.openId, 2)
  })

  test('opens the one that follows when there is one', () => {
    const bill = play(
      edit(1, { price: '120' }),
      { type: 'add' },
      edit(2, { price: '45' }),
      { type: 'toggle', id: 1 },
      { type: 'advance', id: 1 },
    )
    assert.equal(bill.medicines.length, 2)
    assert.equal(bill.openId, 2)
  })
})

describe('opening and closing', () => {
  test('keeps one medicine open at a time', () => {
    const filled = play(edit(1, { price: '120' }), { type: 'add' })
    assert.equal(filled.openId, 2)
    const reopened = billReducer(filled, { type: 'toggle', id: 1 })
    assert.equal(reopened.openId, 1)
    assert.equal(billReducer(reopened, { type: 'toggle', id: 1 }).openId, null)
  })
})

describe('removing and clearing', () => {
  const twoMedicines = () =>
    play(edit(1, { name: 'Napa', price: '120' }), { type: 'add' }, edit(2, { price: '45' }))

  test('removes one medicine and can bring it back', () => {
    const before = twoMedicines()
    const after = billReducer(before, { type: 'remove', id: 1 })
    assert.deepEqual(
      after.medicines.map((medicine) => medicine.id),
      [2],
    )
    assert.equal(after.undo?.message, 'Removed Napa')
    assert.deepEqual(billReducer(after, { type: 'undo' }).medicines, before.medicines)
  })

  test('names an unnamed medicine by its place in the list', () => {
    const after = billReducer(twoMedicines(), { type: 'remove', id: 2 })
    assert.equal(after.undo?.message, 'Removed Medicine 2')
  })

  test('leaves a blank medicine behind when the last one is removed', () => {
    const after = play(edit(1, { price: '120' }), { type: 'remove', id: 1 })
    assert.equal(after.medicines.length, 1)
    assert.ok(isPristine(after.medicines[0]))
    assert.equal(after.openId, after.medicines[0].id)
  })

  test('clears every input back to a single blank medicine', () => {
    const before = twoMedicines()
    const after = billReducer(before, { type: 'clear' })
    assert.equal(after.medicines.length, 1)
    assert.ok(isPristine(after.medicines[0]))
    assert.equal(after.undo?.message, 'Cleared 2 medicines')
  })

  test('can undo a clear', () => {
    const before = twoMedicines()
    const restored = billReducer(billReducer(before, { type: 'clear' }), { type: 'undo' })
    assert.deepEqual(restored.medicines, before.medicines)
    assert.equal(restored.openId, before.openId)
    assert.equal(restored.undo, null)
  })

  test('gives a new medicine an id no earlier one has used', () => {
    const after = play(edit(1, { price: '120' }), { type: 'clear' }, { type: 'undo' }, { type: 'add' })
    const ids = after.medicines.map((medicine) => medicine.id)
    assert.equal(new Set(ids).size, ids.length)
  })

  test('drops the offer to undo once the list is edited again', () => {
    const cleared = billReducer(twoMedicines(), { type: 'clear' })
    const edited = billReducer(cleared, edit(cleared.openId!, { price: '5' }))
    assert.equal(edited.undo, null)
    assert.equal(billReducer(edited, { type: 'undo' }), edited)
  })
})
