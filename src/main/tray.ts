import { Tray, Menu, nativeImage } from 'electron'
import trayIconAsset from '../../resources/tray-icon.png?asset'
import trayTemplateAsset from '../../resources/tray-iconTemplate.png?asset'
import type { DynamicStats } from '@shared/ipc'
import { memoryInUse } from '@shared/memory'

let tray: Tray | null = null

export interface TrayCallbacks {
  onToggleWindow: () => void
  onCheckUpdates: () => void
  onQuit: () => void
}

export function createTray(cb: TrayCallbacks): Tray {
  // macOS gets a monochrome template that the menu bar tints for light and dark
  // mode; elsewhere a color icon. Both load their @2x sibling automatically.
  const isMac = process.platform === 'darwin'
  const image = nativeImage.createFromPath(isMac ? trayTemplateAsset : trayIconAsset)
  if (isMac) image.setTemplateImage(true)

  tray = new Tray(image)
  tray.setToolTip('SysPeek')
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: 'Show / Hide SysPeek', click: () => cb.onToggleWindow() },
      { type: 'separator' },
      { label: 'Check for Updates', click: () => cb.onCheckUpdates() },
      { type: 'separator' },
      { label: 'Quit SysPeek', click: () => cb.onQuit() }
    ])
  )
  tray.on('click', () => cb.onToggleWindow())
  return tray
}

export function updateTrayStats(stats: DynamicStats): void {
  if (!tray) return
  const memPct = stats.mem.total ? Math.round((memoryInUse(stats.mem) / stats.mem.total) * 100) : 0
  const temp = stats.cpuTemp != null ? ` | ${stats.cpuTemp}°C` : ''
  tray.setToolTip(`SysPeek\nCPU ${stats.cpuLoad}%${temp} | RAM ${memPct}%`)
}

export function destroyTray(): void {
  tray?.destroy()
  tray = null
}

export function hasTray(): boolean {
  return tray !== null
}
