import { useSyncExternalStore } from 'react'

export type ThemeName = 'dark' | 'light'

let theme: ThemeName = 'dark'
const listeners = new Set<() => void>()

/** Relative luminance of a #rrggbb color, used to pick text on the accent. */
function luminance(hex: string): number {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return 0
  const n = Number.parseInt(m[1], 16)
  const channel = (v: number): number => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  }
  return (
    0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
  )
}

/** Applies the theme and accent to the document. Charts re-read their colors. */
export function applyTheme(next: ThemeName, accent: string): void {
  const root = document.documentElement
  root.dataset.theme = next
  root.style.setProperty('--accent', accent)
  root.style.setProperty('--accent-ink', luminance(accent) > 0.45 ? '#111113' : '#ffffff')
  if (next !== theme) {
    theme = next
    for (const l of listeners) l()
  }
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

const snapshot = (): ThemeName => theme

export function useTheme(): ThemeName {
  return useSyncExternalStore(subscribe, snapshot, snapshot)
}

/** Reads a design token (CSS custom property) from the document. */
export function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}
