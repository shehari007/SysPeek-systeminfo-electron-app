import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import { CH, type SysApi, type UpdaterApi, type AppSettings } from '@shared/ipc'

// The preload is the only place allowed to touch ipcRenderer. Everything the
// renderer can do is one explicit method here; there is no passthrough.
function subscribe<T>(channel: string, callback: (data: T) => void): () => void {
  const listener = (_event: IpcRendererEvent, data: T): void => callback(data)
  ipcRenderer.on(channel, listener)
  return () => ipcRenderer.removeListener(channel, listener)
}

const sysapi: SysApi = {
  getStatic: () => ipcRenderer.invoke(CH.sysStatic),
  getDynamic: () => ipcRenderer.invoke(CH.sysDynamic),
  getProcesses: () => ipcRenderer.invoke(CH.sysProcesses),
  getWifiNetworks: (rescan?: boolean) => ipcRenderer.invoke(CH.sysWifi, rescan === true),
  getVersions: () => ipcRenderer.invoke(CH.sysVersions),
  getBattery: () => ipcRenderer.invoke(CH.sysBattery),
  getMeta: () => ipcRenderer.invoke(CH.meta),
  getSettings: () => ipcRenderer.invoke(CH.settingsGet),
  setSettings: (patch: Partial<AppSettings>) => ipcRenderer.invoke(CH.settingsSet, patch),
  openExternal: (url: string) => ipcRenderer.invoke(CH.openExternal, url),
  exportReport: () => ipcRenderer.invoke(CH.reportExport),
  relaunchAsAdmin: () => ipcRenderer.invoke(CH.relaunchAdmin),
  onStats: (callback) => subscribe(CH.statsUpdate, callback),
  onSettingsChange: (callback) => subscribe(CH.settingsChanged, callback),
  onOpenSettings: (callback) => subscribe(CH.openSettings, () => callback())
}

const updater: UpdaterApi = {
  check: () => ipcRenderer.invoke(CH.updateCheck),
  getStatus: () => ipcRenderer.invoke(CH.updateGet),
  installNow: () => ipcRenderer.send(CH.updateInstall),
  onStatus: (callback) => subscribe(CH.updateStatus, callback)
}

// Every window that loads this preload runs with contextIsolation and the
// sandbox enabled (see main/index.ts), so the bridge is the only way in. The
// preload deliberately uses nothing beyond `electron` itself: since Electron 45 a
// sandboxed preload no longer gets Node shims such as Buffer or timers.
contextBridge.exposeInMainWorld('sysapi', sysapi)
contextBridge.exposeInMainWorld('updater', updater)
