/**
 * `localStorage` keys, in one place, plus guarded read/write.
 *
 * Touching `localStorage` can throw, not just fail: when access is refused
 * (third-party iframe, "block all cookies", an enterprise policy) even reading
 * the property raises a `SecurityError`. Everything here is read at module
 * evaluation time in the app, so an uncaught exception would leave the whole
 * page blank for a browser setting that has nothing to do with watching an
 * animation. We lose persistence, never the app.
 */
const PREFIX = 'bloub:'

const NAMES = ['cycles', 'cycle', 'forme', 'couleur', 'expression', 'langue'] as const
export type StoredName = (typeof NAMES)[number]

export function key(name: StoredName): string {
  return `${PREFIX}${name}`
}

export function lis(name: StoredName): string | null {
  try {
    return localStorage.getItem(key(name))
  } catch {
    return null
  }
}

export function ecris(name: StoredName, value: string) {
  try {
    localStorage.setItem(key(name), value)
  } catch {
    // storage refused or full: keep going without persisting
  }
}
