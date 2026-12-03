import { useSyncExternalStore } from 'react'
import type { Tone } from './format'

export interface ToastItem {
  id: number
  tone: Exclude<Tone, 'warn' | 'neutral'>
  title: string
  description?: string
}

const DURATION_MS = 4000

let items: ToastItem[] = []
let nextId = 1
const listeners = new Set<() => void>()

function emit(): void {
  for (const l of listeners) l()
}

export function dismissToast(id: number): void {
  items = items.filter((t) => t.id !== id)
  emit()
}

/** Shows a short, self-dismissing confirmation in the corner of the window. */
export function toast(item: Omit<ToastItem, 'id'>): void {
  const id = nextId++
  items = [...items.slice(-2), { ...item, id }]
  emit()
  setTimeout(() => dismissToast(id), DURATION_MS)
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

const snapshot = (): ToastItem[] => items

export function useToasts(): ToastItem[] {
  return useSyncExternalStore(subscribe, snapshot, snapshot)
}
