import type { StaticInfo } from '@shared/ipc'

function startsWithWord(text: string, prefix: string): boolean {
  const first = prefix.split(/\s+/)[0]?.toLowerCase()
  return Boolean(first) && text.toLowerCase().includes(first)
}

/** A human name for the machine: "MacBook Air (13-inch, M4, 2025)", "HP Victus 16". */
export function machineName(info: StaticInfo | null): string {
  const s = info?.system
  if (!s) return info?.osInfo?.hostname ?? 'This computer'
  // macOS reports the marketing name in `version` and an identifier in `model`.
  if (info?.osInfo?.platform === 'darwin' && s.version && /[a-z]/i.test(s.version)) {
    return s.version
  }
  const model = (s.model || '').trim()
  const maker = (s.manufacturer || '').trim()
  if (!model) return maker || info?.osInfo?.hostname || 'This computer'
  if (!maker || startsWithWord(model, maker)) return model
  return `${maker} ${model}`
}

/** Processor name with its maker, without doubling it ("Apple M4", "Intel Core i5"). */
export function cpuName(info: StaticInfo | null, fallback = ''): string {
  const c = info?.cpu
  const brand = (c?.brand || fallback).trim()
  const maker = (c?.manufacturer || '').trim()
  if (!brand) return maker
  if (!maker || startsWithWord(brand, maker)) return brand
  return `${maker} ${brand}`
}
