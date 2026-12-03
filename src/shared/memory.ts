import type { MemStats } from './ipc'

/**
 * Memory held by applications, excluding reclaimable cache.
 *
 * systeminformation's `used` is total minus free, which on macOS and Linux also
 * counts file cache the OS hands back on demand, so a healthy Mac reads ~99%.
 * `active` excludes that cache; on Windows it equals `used`. The UI, the tray
 * and the threshold alerts all use this one definition so they agree.
 */
export function memoryInUse(mem: Pick<MemStats, 'used' | 'active'>): number {
  if (mem.active > 0 && mem.active <= mem.used) return mem.active
  return mem.used
}
