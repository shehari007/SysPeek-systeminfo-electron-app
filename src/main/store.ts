import Store from 'electron-store'
import type { AppSettings } from '@shared/ipc'

export const defaultSettings: AppSettings = {
  theme: 'dark',
  accentColor: '#3b82f6',
  startMode: 'maximized',
  refreshMs: 2000,
  showSystemDrives: false,
  minimizeToTray: true,
  closeToTray: false,
  launchAtStartup: false,
  notificationsEnabled: true,
  thresholds: { cpuTemp: 85, cpuLoad: 90, memUsage: 90, diskUsage: 90 },
  hasOnboarded: false
}

export interface WindowBounds {
  width: number
  height: number
  x?: number
  y?: number
  maximized: boolean
}

interface StoreSchema {
  settings: AppSettings
  windowBounds: WindowBounds
}

// electron-store reads app.getPath('userData') in its constructor, so it is
// created lazily on first use rather than at module import time.
let store: Store<StoreSchema> | null = null

function db(): Store<StoreSchema> {
  if (!store) {
    store = new Store<StoreSchema>({
      name: 'syspeek-config',
      defaults: {
        settings: defaultSettings,
        windowBounds: { width: 1280, height: 800, maximized: true }
      }
    })
  }
  return store
}

export function getSettings(): AppSettings {
  const saved = db().get('settings')
  return {
    ...defaultSettings,
    ...saved,
    thresholds: { ...defaultSettings.thresholds, ...(saved?.thresholds ?? {}) }
  }
}

/**
 * Keeps only known keys whose value has the same type as the default. The patch
 * arrives over IPC from the renderer, so it is treated as untrusted input rather
 * than spread into the stored settings as is.
 */
function sanitize(patch: Partial<AppSettings>): Partial<AppSettings> {
  const clean: Record<string, unknown> = {}
  for (const key of Object.keys(defaultSettings) as (keyof AppSettings)[]) {
    const value = (patch as Record<string, unknown>)[key]
    if (value === undefined || key === 'thresholds') continue
    if (typeof value === typeof defaultSettings[key]) clean[key] = value
  }
  if (patch.thresholds && typeof patch.thresholds === 'object') {
    const t: Record<string, number> = {}
    for (const key of Object.keys(defaultSettings.thresholds)) {
      const value = (patch.thresholds as unknown as Record<string, unknown>)[key]
      if (typeof value === 'number' && Number.isFinite(value)) t[key] = value
    }
    clean.thresholds = t
  }
  if (clean.theme !== undefined && clean.theme !== 'dark' && clean.theme !== 'light') {
    delete clean.theme
  }
  if (
    clean.startMode !== undefined &&
    !['maximized', 'fullscreen', 'remember'].includes(clean.startMode as string)
  ) {
    delete clean.startMode
  }
  if (typeof clean.refreshMs === 'number') {
    clean.refreshMs = Math.min(60_000, Math.max(1_000, Math.round(clean.refreshMs)))
  }
  return clean as Partial<AppSettings>
}

export function setSettings(input: Partial<AppSettings>): AppSettings {
  const patch = sanitize(input)
  const current = getSettings()
  const next: AppSettings = {
    ...current,
    ...patch,
    thresholds: { ...current.thresholds, ...(patch.thresholds ?? {}) }
  }
  db().set('settings', next)
  return next
}

export function getBounds(): WindowBounds {
  return db().get('windowBounds')
}

export function setBounds(bounds: WindowBounds): void {
  db().set('windowBounds', bounds)
}
