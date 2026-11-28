const STORAGE_KEY = 'medicine-calculator.v1'

/**
 * What the calculator keeps on this device. The list is not typed here: what
 * comes back may be from an older version or edited by hand, so the bill
 * checks it before using it.
 */
export interface Saved {
  medicines: unknown
}

/** What was saved on this device last time, or null. Its contents are not trusted. */
export function loadSaved(): Partial<Saved> | null {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    return saved && typeof saved === 'object' ? saved : null
  } catch {
    return null
  }
}

export function save(data: Saved) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    // Storage is blocked or full. The calculator still works; it just won't
    // remember the list after the page is closed.
  }
}
