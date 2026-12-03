import type { FsVolume } from '@shared/ipc'

const SYSTEM_PATHS = ['/system/volumes/', '/private/', '/dev', '/vm', '/snap/', '/boot/efi']

/**
 * True for OS-managed volumes (macOS system snapshots, firmware partitions, snap
 * loop mounts) that clutter a usage list without telling the user anything.
 */
export function isSystemVolume(v: FsVolume): boolean {
  const mount = (v.mount || '').toLowerCase()
  if (mount === '/') return false
  return SYSTEM_PATHS.some((p) => mount.includes(p)) || mount.startsWith('/system')
}

export function visibleVolumes(volumes: FsVolume[], showSystem: boolean): FsVolume[] {
  return showSystem ? volumes : volumes.filter((v) => !isSystemVolume(v))
}
