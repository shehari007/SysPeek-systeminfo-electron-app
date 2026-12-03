import { useSyncExternalStore } from 'react'
import type { DynamicStats } from '@shared/ipc'
import { memoryInUse } from '@shared/memory'
import { sysapi } from './api'

/**
 * Live telemetry store.
 *
 * Samples pushed from the main process land in a module-level store exposed
 * through useSyncExternalStore, so only components that read live data
 * re-render on a tick; the shell and static pages stay still.
 *
 * The rolling history lives here too, not in a component, so charts keep their
 * last few minutes when you move between pages instead of starting empty.
 */
export const HISTORY_SAMPLES = 120

export interface LiveHistory {
  /** Sample time stamps in seconds (uPlot's time unit). */
  t: number[]
  cpu: number[]
  mem: number[]
  rx: number[]
  tx: number[]
  diskRead: (number | null)[]
  diskWrite: (number | null)[]
}

const EMPTY_HISTORY: LiveHistory = {
  t: [],
  cpu: [],
  mem: [],
  rx: [],
  tx: [],
  diskRead: [],
  diskWrite: []
}

let current: DynamicStats | null = null
let history: LiveHistory = EMPTY_HISTORY
const listeners = new Set<() => void>()
let started = false

function append<T>(arr: T[], value: T): T[] {
  const next =
    arr.length >= HISTORY_SAMPLES ? arr.slice(arr.length - HISTORY_SAMPLES + 1) : arr.slice()
  next.push(value)
  return next
}

function ingest(s: DynamicStats): void {
  current = s
  const memPct = memoryPercent(s)
  history = {
    t: append(history.t, s.timestamp / 1000),
    cpu: append(history.cpu, s.cpuLoad),
    mem: append(history.mem, Number(memPct.toFixed(1))),
    rx: append(history.rx, s.net.rx),
    tx: append(history.tx, s.net.tx),
    diskRead: append(history.diskRead, s.disks.readBytes),
    diskWrite: append(history.diskWrite, s.disks.writeBytes)
  }
  for (const listener of listeners) listener()
}

function ensureStarted(): void {
  if (started) return
  started = true
  sysapi.onStats(ingest)
}

function subscribe(callback: () => void): () => void {
  ensureStarted()
  listeners.add(callback)
  return () => {
    listeners.delete(callback)
  }
}

const getCurrent = (): DynamicStats | null => current
const getHistory = (): LiveHistory => history

export function useLiveStats(): DynamicStats | null {
  return useSyncExternalStore(subscribe, getCurrent, getCurrent)
}

export function useLiveHistory(): LiveHistory {
  return useSyncExternalStore(subscribe, getHistory, getHistory)
}

export { memoryInUse }

/** Share of physical memory held by applications (cache excluded). */
export function memoryPercent(s: DynamicStats | null): number {
  return s && s.mem.total ? (memoryInUse(s.mem) / s.mem.total) * 100 : 0
}
