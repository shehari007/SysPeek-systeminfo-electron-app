import si from 'systeminformation'
import { exec } from 'node:child_process'
import type {
  StaticInfo,
  DynamicStats,
  DiskIoStats,
  ProcessSnapshot,
  ProcessInfo,
  FsVolume,
  WifiNetwork,
  ToolVersions,
  BatteryInfo
} from '@shared/ipc'
import { liveCpuGHz, diskCounters } from './perfcounters'
import { getSensors } from './sensors'

const isWindows = process.platform === 'win32'

/* -------------------------------------------------------------------------- */
/* Static inventory                                                            */
/* -------------------------------------------------------------------------- */

// The inventory never changes during a session, so it is gathered once. Caching
// the promise rather than the result also means concurrent callers (the UI and a
// report export, say) share one probe instead of starting two.
let staticPromise: Promise<StaticInfo> | null = null

export function getStatic(): Promise<StaticInfo> {
  if (!staticPromise) {
    staticPromise = si
      .get({
        cpu: '*',
        cpuCache: '*',
        mem: '*',
        memLayout: '*',
        graphics: 'controllers, displays',
        battery: '*',
        osInfo: '*',
        uuid: '*',
        diskLayout: '*',
        networkInterfaces: '*',
        networkGatewayDefault: '*',
        networkInterfaceDefault: '*',
        system: '*',
        bios: '*',
        baseboard: '*',
        chassis: '*',
        audio: '*',
        bluetoothDevices: '*',
        printer: '*',
        usb: '*'
      })
      .then(async (data) => {
        const info = data as unknown as StaticInfo
        // On macOS the display probe shares system_profiler with several other
        // probes at startup and occasionally comes back empty. One quiet retry,
        // after the burst, fixes that without slowing the first paint.
        if (info.graphics && (info.graphics.displays ?? []).length === 0) {
          const again = await si.graphics().catch(() => null)
          if (again?.displays?.length) info.graphics.displays = again.displays
        }
        return info
      })
      .catch((err: unknown) => {
        staticPromise = null
        throw err
      })
  }
  return staticPromise
}

/* -------------------------------------------------------------------------- */
/* On-demand probes                                                            */
/* -------------------------------------------------------------------------- */

// A Wi-Fi scan takes several seconds, so it runs only when the Wi-Fi page asks,
// and a recent result is reused unless the user explicitly rescans.
const WIFI_TTL_MS = 60_000
let wifiCache: { at: number; data: WifiNetwork[] } | null = null
let wifiPending: Promise<WifiNetwork[]> | null = null

export function getWifiNetworks(rescan = false): Promise<WifiNetwork[]> {
  if (!rescan && wifiCache && Date.now() - wifiCache.at < WIFI_TTL_MS) {
    return Promise.resolve(wifiCache.data)
  }
  if (!wifiPending) {
    wifiPending = si
      .wifiNetworks()
      .then((data) => {
        wifiCache = { at: Date.now(), data: data ?? [] }
        return wifiCache.data
      })
      .finally(() => {
        wifiPending = null
      })
  }
  return wifiPending
}

// The tool version sweep shells out to dozens of binaries, so it also waits
// until the Operating System page needs it.
let versionsPromise: Promise<ToolVersions> | null = null

export function getVersions(): Promise<ToolVersions> {
  if (!versionsPromise) {
    versionsPromise = si.versions('*').catch((err: unknown) => {
      versionsPromise = null
      throw err
    })
  }
  return versionsPromise
}

/** Charge level and power source change while the app runs, so they are re-read. */
export function getBattery(): Promise<BatteryInfo> {
  return si.battery()
}

/* -------------------------------------------------------------------------- */
/* Live telemetry                                                              */
/* -------------------------------------------------------------------------- */

// Values that change slowly or never are cached so each tick only pays for what
// actually moves. `si.cpu()` (identity) costs tens of milliseconds, volume usage
// spawns a process per call on Windows, and the temperature probe is either
// covered by the sensor bridge (Windows) or rarely changes between ticks.
let cpuIdentity: { brand: string; speed: number } | null = null

const FS_TTL_MS = 15_000
let fsCache: { at: number; data: FsVolume[] } | null = null
let fsPending: Promise<FsVolume[]> | null = null

const TEMP_TTL_MS = 5_000
let tempCache: { at: number; value: number | null } | null = null

async function getCpuIdentity(): Promise<{ brand: string; speed: number }> {
  if (!cpuIdentity) {
    const cpu = await si.cpu()
    cpuIdentity = { brand: cpu.brand || 'Unknown CPU', speed: cpu.speed || 0 }
  }
  return cpuIdentity
}

function refreshVolumes(): Promise<FsVolume[]> {
  if (!fsPending) {
    fsPending = si
      .fsSize()
      .then((fs) => {
        const data = (fs || [])
          .filter((v) => v.size > 0)
          .map((v) => ({
            fs: v.fs,
            type: v.type,
            size: v.size,
            used: v.used,
            available: v.available,
            use: v.use,
            mount: v.mount
          }))
        fsCache = { at: Date.now(), data }
        return data
      })
      .finally(() => {
        fsPending = null
      })
  }
  return fsPending
}

async function getVolumes(): Promise<FsVolume[]> {
  if (!fsCache) return refreshVolumes()
  // Serve the last reading and refresh in the background once it is stale.
  if (Date.now() - fsCache.at > FS_TTL_MS) refreshVolumes().catch(() => {})
  return fsCache.data
}

async function getCpuTemp(): Promise<number | null> {
  if (isWindows) return null
  if (tempCache && Date.now() - tempCache.at < TEMP_TTL_MS) return tempCache.value
  const t = await si.cpuTemperature()
  const value = typeof t.main === 'number' && t.main > 0 ? t.main : null
  tempCache = { at: Date.now(), value }
  return value
}

async function getDiskIo(): Promise<DiskIoStats> {
  if (isWindows) {
    const c = diskCounters()
    return {
      readBytes: c?.readBytes ?? null,
      writeBytes: c?.writeBytes ?? null,
      readOps: c?.readOps ?? null,
      writeOps: c?.writeOps ?? null,
      totalOps: null
    }
  }
  const [fs, io] = await Promise.all([
    si.fsStats().catch(() => null),
    si.disksIO().catch(() => null)
  ])
  return {
    readBytes: fs?.rx_sec ?? null,
    writeBytes: fs?.wx_sec ?? null,
    readOps: io?.rIO_sec ?? null,
    writeOps: io?.wIO_sec ?? null,
    totalOps: io?.tIO ?? null
  }
}

export async function getDynamic(): Promise<DynamicStats> {
  const [load, speed, identity, temp, mem, disks, net, fsSize] = await Promise.all([
    si.currentLoad(),
    si.cpuCurrentSpeed(),
    getCpuIdentity(),
    getCpuTemp().catch(() => null),
    si.mem(),
    getDiskIo(),
    si.networkStats(),
    getVolumes().catch(() => fsCache?.data ?? [])
  ])

  const netArray = Array.isArray(net) ? net : net ? [net] : []
  const netAgg = netArray.reduce(
    (acc, n) => ({
      rx: acc.rx + (n.rx_sec || 0),
      tx: acc.tx + (n.tx_sec || 0),
      rxTotal: acc.rxTotal + (n.rx_bytes || 0),
      txTotal: acc.txTotal + (n.tx_bytes || 0),
      iface: n.iface || acc.iface
    }),
    { rx: 0, tx: 0, rxTotal: 0, txTotal: 0, iface: '' }
  )

  const sensors = getSensors()

  return {
    cpuLoad: Number((load.currentLoad || 0).toFixed(1)),
    cpuSpeed: liveCpuGHz(identity.speed) ?? (speed.avg || speed.min || 0),
    cpuTemp: sensors.cpuTemp ?? temp,
    cpuModel: identity.brand,
    cpuCores: (load.cpus || []).map((c) => Number((c.load || 0).toFixed(1))),
    mem: {
      total: mem.total || 0,
      used: mem.used || 0,
      free: mem.free || 0,
      active: mem.active || 0,
      available: mem.available || 0,
      buffcache: mem.buffcache || 0,
      slab: mem.slab || 0,
      swaptotal: mem.swaptotal || 0,
      swapused: mem.swapused || 0,
      swapfree: mem.swapfree || 0
    },
    disks,
    net: netAgg,
    fsSize,
    uptime: si.time()?.uptime || 0,
    sensors,
    timestamp: Date.now()
  }
}

/* -------------------------------------------------------------------------- */
/* Processes                                                                   */
/* -------------------------------------------------------------------------- */

export async function getProcesses(limit = 300): Promise<ProcessSnapshot> {
  const procs = await si.processes()
  const list: ProcessInfo[] = (procs.list || [])
    .sort((a, b) => (b.cpu || 0) - (a.cpu || 0))
    .slice(0, limit)
    .map((p) => ({
      pid: p.pid,
      name: p.name || '',
      cpu: p.cpu || 0,
      mem: p.mem || 0,
      memRss: p.memRss || 0,
      memVsz: p.memVsz || 0,
      user: p.user || '',
      command: p.command || '',
      state: p.state || '',
      priority: p.priority || 0,
      started: p.started || ''
    }))
  return { all: Number.isFinite(procs.all) ? procs.all : list.length, list }
}

/** Best effort admin/root detection used to surface elevated-only fields in the UI. */
export function isElevated(): Promise<boolean> {
  return new Promise((resolve) => {
    if (isWindows) {
      exec('net session', { windowsHide: true }, (err) => resolve(!err))
    } else {
      resolve(typeof process.getuid === 'function' && process.getuid() === 0)
    }
  })
}
