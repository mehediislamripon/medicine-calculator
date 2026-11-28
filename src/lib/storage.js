const STORAGE_KEY = 'medicine-calculator.v1'

/** What was saved on this device last time, or null. Its contents are not trusted. */
export function loadSaved() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    return saved && typeof saved === 'object' ? saved : null
  } catch {
    return null
  }
}

export function save(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    // Storage is blocked or full. The calculator still works; it just won't
    // remember the list after the page is closed.
  }
}
