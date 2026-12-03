import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process'

/**
 * Windows performance counters, streamed by the built-in `typeperf` tool.
 *
 * systeminformation cannot read two things on Windows that people expect from a
 * monitor: the live turbo clock (it reports the nominal base frequency) and disk
 * throughput (`disksIO` and `fsStats` are not implemented there). Both are
 * exposed as PDH counters that a standard user can read, so one long-lived
 * `typeperf` process per group streams them, which is far cheaper than spawning a
 * query on every poll. Each group runs in its own process so that a counter that
 * is missing on one machine cannot take the others down with it.
 *
 * `typeperf` prints CSV: a header row, then one row per sample with the time
 * stamp followed by one quoted value per counter.
 */
interface CounterGroup {
  counters: string[]
  values: (number | null)[]
  proc: ChildProcessWithoutNullStreams | null
}

const SAMPLE_SECONDS = '2'

const groups = {
  // "% Processor Performance" is the current clock as a percentage of base; it
  // rises above 100 during turbo, so liveGHz = baseGHz * percent / 100.
  clock: makeGroup(['\\Processor Information(_Total)\\% Processor Performance']),
  disk: makeGroup([
    '\\PhysicalDisk(_Total)\\Disk Read Bytes/sec',
    '\\PhysicalDisk(_Total)\\Disk Write Bytes/sec',
    '\\PhysicalDisk(_Total)\\Disk Reads/sec',
    '\\PhysicalDisk(_Total)\\Disk Writes/sec'
  ])
}

function makeGroup(counters: string[]): CounterGroup {
  return { counters, values: counters.map(() => null), proc: null }
}

function parseRow(group: CounterGroup, line: string): void {
  const cells = [...line.matchAll(/"([^"]*)"/g)].map((m) => m[1])
  // First cell is the time stamp; the header row has counter paths instead of
  // numbers and is skipped by the finite check.
  if (cells.length !== group.counters.length + 1) return
  const values = cells.slice(1).map((c) => Number.parseFloat(c))
  if (!values.some(Number.isFinite)) return
  group.values = values.map((v) => (Number.isFinite(v) ? v : null))
}

function startGroup(group: CounterGroup): void {
  if (group.proc) return
  try {
    const proc = spawn('typeperf', [...group.counters, '-si', SAMPLE_SECONDS], {
      windowsHide: true
    })
    group.proc = proc
    let buffer = ''
    proc.stdout.on('data', (chunk: Buffer) => {
      buffer += chunk.toString()
      const lines = buffer.split(/\r?\n/)
      buffer = lines.pop() ?? ''
      for (const line of lines) parseRow(group, line)
    })
    const reset = (): void => {
      group.values = group.counters.map(() => null)
      group.proc = null
    }
    proc.on('error', reset)
    proc.on('exit', reset)
  } catch {
    group.proc = null
  }
}

export function startPerfCounters(): void {
  if (process.platform !== 'win32') return
  startGroup(groups.clock)
  startGroup(groups.disk)
}

export function stopPerfCounters(): void {
  for (const group of Object.values(groups)) {
    try {
      group.proc?.kill()
    } catch {
      /* already gone */
    }
    group.proc = null
  }
}

/** Live effective clock in GHz, or null when the counter is unavailable. */
export function liveCpuGHz(baseGHz: number): number | null {
  const percent = groups.clock.values[0]
  if (percent == null || !baseGHz) return null
  return Number(((baseGHz * percent) / 100).toFixed(2))
}

export interface DiskCounters {
  readBytes: number | null
  writeBytes: number | null
  readOps: number | null
  writeOps: number | null
}

/** Latest disk throughput sample, or null when the counters are not running. */
export function diskCounters(): DiskCounters | null {
  if (!groups.disk.proc) return null
  const [readBytes, writeBytes, readOps, writeOps] = groups.disk.values
  return { readBytes, writeBytes, readOps, writeOps }
}
