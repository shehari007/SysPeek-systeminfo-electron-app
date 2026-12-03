import { useEffect, useMemo, useState } from 'react'
import type { AppSettings, StaticInfo } from '@shared/ipc'
import { sysapi } from '../../lib/api'
import { memoryInUse, memoryPercent, useLiveHistory, useLiveStats } from '../../lib/live'
import {
  formatBytes,
  formatCount,
  formatDuration,
  formatGHz,
  formatPercent,
  formatSpeed,
  formatTemp,
  joinParts,
  splitUnit
} from '../../lib/format'
import { visibleVolumes } from '../../lib/volumes'
import { cpuName, machineName } from '../../lib/machine'
import { Facts, Grid, Hero, KeyRow, Meter, Metric, Page, Panel, Section, SegBar } from '../ui/kit'
import { Switch } from '../ui/controls'
import TimeSeries from '../Charts/TimeSeries'
import CoreBars from '../Charts/CoreBars'
import Sensors from '../Charts/Sensors'
import VolumesTable from '../StorageDevices/VolumesTable'

const PROCESS_COUNT_MS = 30_000
const SPARK_HEIGHT = 56

const pct = (v: number): string => `${v.toFixed(1)}%`

interface OverviewProps {
  info: StaticInfo | null
  settings: AppSettings | null
  onChangeSettings: (patch: Partial<AppSettings>) => void
}

export default function Overview({
  info,
  settings,
  onChangeSettings
}: OverviewProps): React.JSX.Element {
  const live = useLiveStats()
  const h = useLiveHistory()
  const [processCount, setProcessCount] = useState<number | null>(null)

  // Enumerating processes is not free, so the count refreshes on a slow cadence.
  useEffect(() => {
    let active = true
    const load = (): void => {
      sysapi
        .getProcesses()
        .then((snap) => {
          if (active) setProcessCount(snap.all)
        })
        .catch(() => {})
    }
    load()
    const id = window.setInterval(load, PROCESS_COUNT_MS)
    return () => {
      active = false
      window.clearInterval(id)
    }
  }, [])

  const showSystem = settings?.showSystemDrives ?? false
  const volumes = useMemo(
    () => visibleVolumes(live?.fsSize ?? [], showSystem),
    [live?.fsSize, showSystem]
  )

  const cpu = live?.cpuLoad ?? 0
  const memPct = memoryPercent(live)
  const mem = live?.mem
  const net = live?.net
  const disk = live?.disks
  const hasDiskRate = disk ? disk.readBytes !== null || disk.writeBytes !== null : true

  const title = machineName(info)
  const sub = joinParts(
    cpuName(info, live?.cpuModel),
    mem?.total ? `${formatBytes(mem.total, 0)} memory` : null,
    info?.osInfo ? `${info.osInfo.distro} ${info.osInfo.release}` : null
  )

  const [netValue, netUnit] = splitUnit(formatSpeed((net?.rx ?? 0) + (net?.tx ?? 0)))
  const [diskValue, diskUnit] = hasDiskRate
    ? splitUnit(formatSpeed((disk?.readBytes ?? 0) + (disk?.writeBytes ?? 0)))
    : ['—', '']

  // Memory composition: what applications hold, reclaimable cache, and free.
  const total = mem?.total ?? 0
  const inUse = mem ? memoryInUse(mem) : 0
  const cached = mem ? Math.max(0, mem.used - inUse) : 0
  const free = Math.max(0, total - inUse - cached)

  return (
    <Page>
      <Hero title={title} sub={sub || 'Reading system identity…'} />

      <Facts
        items={[
          { label: 'Uptime', value: live ? formatDuration(live.uptime) : '—' },
          { label: 'Processes', value: formatCount(processCount) },
          { label: 'Received since boot', value: net ? formatBytes(net.rxTotal) : '—' },
          { label: 'Sent since boot', value: net ? formatBytes(net.txTotal) : '—' }
        ]}
      />

      <Grid cols={4}>
        <Panel>
          <Metric
            label="CPU"
            value={live ? cpu.toFixed(1) : '—'}
            unit="%"
            sub={joinParts(
              live?.cpuSpeed ? formatGHz(live.cpuSpeed) : null,
              live?.cpuTemp != null ? formatTemp(live.cpuTemp) : null
            )}
          >
            <div className="metric-chart">
              <TimeSeries
                label="CPU load"
                t={h.t}
                series={[{ label: 'CPU', values: h.cpu, color: 'series-1' }]}
                yMax={100}
                height={SPARK_HEIGHT}
                format={pct}
              />
            </div>
          </Metric>
        </Panel>
        <Panel>
          <Metric
            label="Memory"
            value={live ? memPct.toFixed(1) : '—'}
            unit="%"
            sub={mem ? `${formatBytes(inUse)} of ${formatBytes(mem.total)}` : ''}
          >
            <div className="metric-chart">
              <TimeSeries
                label="Memory in use"
                t={h.t}
                series={[{ label: 'Memory', values: h.mem, color: 'series-1' }]}
                yMax={100}
                height={SPARK_HEIGHT}
                format={pct}
              />
            </div>
          </Metric>
        </Panel>
        <Panel>
          <Metric
            label="Network"
            aside={net?.iface ? <span className="muted">{net.iface}</span> : null}
            value={live ? netValue : '—'}
            unit={live ? netUnit : ''}
          >
            <div className="keys">
              <KeyRow color="var(--series-1)" label="Download" value={formatSpeed(net?.rx ?? 0)} />
              <KeyRow color="var(--series-2)" label="Upload" value={formatSpeed(net?.tx ?? 0)} />
            </div>
            <div className="metric-chart">
              <TimeSeries
                label="Network throughput"
                t={h.t}
                series={[
                  { label: 'Download', values: h.rx, color: 'series-1' },
                  { label: 'Upload', values: h.tx, color: 'series-2' }
                ]}
                yFloor={64 * 1024}
                height={SPARK_HEIGHT - 18}
                format={formatSpeed}
              />
            </div>
          </Metric>
        </Panel>
        <Panel>
          <Metric
            label="Disk"
            value={live ? diskValue : '—'}
            unit={live ? diskUnit : ''}
            aside={hasDiskRate ? null : <span className="muted">Not reported</span>}
          >
            <div className="keys">
              <KeyRow color="var(--series-1)" label="Read" value={formatSpeed(disk?.readBytes)} />
              <KeyRow color="var(--series-2)" label="Write" value={formatSpeed(disk?.writeBytes)} />
            </div>
            <div className="metric-chart">
              <TimeSeries
                label="Disk throughput"
                t={h.t}
                series={[
                  { label: 'Read', values: h.diskRead, color: 'series-1' },
                  { label: 'Write', values: h.diskWrite, color: 'series-2' }
                ]}
                yFloor={256 * 1024}
                height={SPARK_HEIGHT - 18}
                format={formatSpeed}
              />
            </div>
          </Metric>
        </Panel>
      </Grid>

      <Grid cols="wide-left">
        <Panel
          title="Processor"
          sub={live ? `${live.cpuCores.length} logical cores` : undefined}
          aside={<span className="muted num">{live ? formatPercent(cpu, 1) : ''}</span>}
          pad
        >
          <CoreBars cores={live?.cpuCores ?? []} height={150} />
        </Panel>
        <Panel title="Memory" sub={total ? `${formatBytes(total)} installed` : undefined} pad>
          <div className="stack">
            <SegBar
              total={total}
              parts={[
                {
                  label: 'In use',
                  value: inUse,
                  color: 'var(--series-1)',
                  display: formatBytes(inUse)
                },
                {
                  label: 'Cached',
                  value: cached,
                  color: 'var(--series-3)',
                  display: formatBytes(cached)
                },
                { label: 'Free', value: free, color: 'var(--ink-4)', display: formatBytes(free) }
              ]}
            />
            {mem && mem.swaptotal > 0 ? (
              <Meter
                label="Swap"
                value={`${formatBytes(mem.swapused)} of ${formatBytes(mem.swaptotal)}`}
                percent={(mem.swapused / mem.swaptotal) * 100}
                small
              />
            ) : null}
          </div>
        </Panel>
      </Grid>

      <Sensors sensors={live?.sensors} platform={info?.osInfo?.platform} />

      <Section
        title="Volumes"
        desc={live ? `${volumes.length} of ${live.fsSize.length} shown` : undefined}
        aside={
          <>
            <span>System volumes</span>
            <Switch
              label="Show system volumes"
              checked={showSystem}
              onChange={(v) => onChangeSettings({ showSystemDrives: v })}
            />
          </>
        }
      >
        <Panel>
          <VolumesTable volumes={volumes} />
        </Panel>
      </Section>
    </Page>
  )
}
