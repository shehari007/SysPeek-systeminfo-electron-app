// Formatting helpers so every page renders values the same way.

/** Placeholder for a value the system did not report. */
export const NONE = '—'

const BYTE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB', 'PB']

export function formatBytes(bytes: number | null | undefined, decimals = 1): string {
  if (bytes === null || bytes === undefined || !Number.isFinite(bytes)) return NONE
  if (bytes === 0) return '0 B'
  const i = Math.min(
    Math.max(0, Math.floor(Math.log(Math.abs(bytes)) / Math.log(1024))),
    BYTE_UNITS.length - 1
  )
  const value = bytes / Math.pow(1024, i)
  return `${value.toFixed(i === 0 ? 0 : decimals)} ${BYTE_UNITS[i]}`
}

export function formatSpeed(bytesPerSec: number | null | undefined): string {
  if (bytesPerSec === null || bytesPerSec === undefined || !Number.isFinite(bytesPerSec)) {
    return NONE
  }
  return `${formatBytes(Math.max(0, bytesPerSec), 1)}/s`
}

/** Splits "1.2 GB/s" into ["1.2", "GB/s"] so a metric can set the unit smaller. */
export function splitUnit(formatted: string): [string, string] {
  const i = formatted.indexOf(' ')
  return i === -1 ? [formatted, ''] : [formatted.slice(0, i), formatted.slice(i + 1)]
}

export function formatGHz(value: number | null | undefined): string {
  if (!value) return NONE
  return `${value.toFixed(2)} GHz`
}

export function formatMHz(value: number | null | undefined): string {
  if (!value) return NONE
  if (value >= 1000) return `${(value / 1000).toFixed(2)} GHz`
  return `${value} MHz`
}

export function formatPercent(value: number | null | undefined, digits = 0): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return NONE
  return `${value.toFixed(digits)}%`
}

export function formatCount(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return NONE
  return value.toLocaleString()
}

export function formatDuration(seconds: number | null | undefined): string {
  if (!seconds || seconds < 0) return NONE
  const d = Math.floor(seconds / 86400)
  const h = Math.floor((seconds % 86400) / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  if (d > 0) return `${d}d ${h}h ${m}m`
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}

export function formatHours(hours: number | null | undefined): string {
  if (hours === null || hours === undefined || !Number.isFinite(hours)) return NONE
  if (hours < 24) return `${hours} h`
  return `${hours.toLocaleString()} h (${Math.floor(hours / 24).toLocaleString()} days)`
}

export function formatClock(ms: number): string {
  return new Date(ms).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

export function formatTemp(celsius: number | null | undefined): string {
  if (celsius === null || celsius === undefined || !Number.isFinite(celsius)) return NONE
  return `${Math.round(celsius)} °C`
}

// Values drivers and the OS use to mean "not available". macOS also hands apps
// an anonymized all-zero MAC address instead of the real one.
const PLACEHOLDERS = new Set([
  'n/a',
  'unknown',
  'default string',
  'to be filled by o.e.m.',
  'not specified',
  '00:00:00:00:00:00',
  '02:00:00:00:00:00'
])

/**
 * Normalizes a reported value for display. Returns null for anything that means
 * "not reported" so the property list can show a quiet placeholder.
 */
export function text(value: unknown, suffix = ''): string | null {
  if (value === null || value === undefined || value === -1) return null
  if (typeof value === 'number' && !Number.isFinite(value)) return null
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  const s = String(value).trim()
  if (!s || PLACEHOLDERS.has(s.toLowerCase())) return null
  return `${s}${suffix}`
}

export function yesNo(value: boolean | null | undefined): string | null {
  if (value === null || value === undefined) return null
  return value ? 'Yes' : 'No'
}

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count.toLocaleString()} ${count === 1 ? one : many}`
}

export type Tone = 'good' | 'warn' | 'bad' | 'info' | 'neutral'

/** Severity of a utilization figure: quiet below the warning line. */
export function loadTone(percent: number, warnAt = 75, badAt = 90): Tone | undefined {
  if (percent >= badAt) return 'bad'
  if (percent >= warnAt) return 'warn'
  return undefined
}

export function tempTone(celsius: number | null | undefined): Tone | undefined {
  if (celsius === null || celsius === undefined) return undefined
  if (celsius >= 90) return 'bad'
  if (celsius >= 75) return 'warn'
  return undefined
}

export function platformName(platform: string | undefined): string {
  if (platform === 'darwin') return 'macOS'
  if (platform === 'win32') return 'Windows'
  if (platform === 'linux') return 'Linux'
  return platform ?? ''
}

/** Joins the parts that exist with a middle dot. */
export function joinParts(...parts: (string | null | undefined | false)[]): string {
  return parts.filter(Boolean).join(' · ')
}

/** Joins the parts that exist with a space ("Apple" + "M4" -> "Apple M4"). */
export function words(...parts: (string | null | undefined | false)[]): string {
  return parts.filter(Boolean).join(' ')
}
