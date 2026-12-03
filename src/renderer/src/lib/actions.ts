import { sysapi, updater } from './api'
import { toast } from './toast'

// Remembers that the user asked for this check, so "no update" can be confirmed
// to them instead of passing silently like the automatic check on launch.
let manualCheck = false

export function checkForUpdates(): void {
  manualCheck = true
  toast({ tone: 'info', title: 'Checking for updates…' })
  updater.check().catch(() => {})
}

export function consumeManualCheck(): boolean {
  const was = manualCheck
  manualCheck = false
  return was
}

export async function exportReport(): Promise<void> {
  const res = await sysapi.exportReport()
  if (res.ok) toast({ tone: 'good', title: 'Report exported', description: res.path })
  else if (!res.canceled) toast({ tone: 'bad', title: 'Export failed', description: res.error })
}
