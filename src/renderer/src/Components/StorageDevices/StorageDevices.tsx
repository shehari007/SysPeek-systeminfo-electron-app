import { useMemo } from 'react'
import type { AppSettings, StaticInfo } from '@shared/ipc'
import type { Systeminformation } from 'systeminformation'
import { sysapi } from '../../lib/api'
import { useLiveHistory, useLiveStats } from '../../lib/live'
import {
  formatBytes,
  formatCount,
  formatHours,
  formatSpeed,
  formatTemp,
  joinParts,
  plural,
  text,
  yesNo,
  type Tone
} from '../../lib/format'
import { visibleVolumes } from '../../lib/volumes'
import { Badge, Facts, Hero, KeyRow, Page, Panel, Props, Section, type Prop } from '../ui/kit'
import { DataTable, type Column } from '../ui/DataTable'
import { Switch } from '../ui/controls'
import TimeSeries from '../Charts/TimeSeries'
import VolumesTable from './VolumesTable'

type Drive = Systeminformation.DiskLayoutData

function smartTone(status: string | undefined): Tone {
  const s = (status ?? '').toLowerCase()
  if (s === 'ok' || s === 'passed') return 'good'
  if (!s || s === 'unknown') return 'neutral'
  return 'bad'
}

function smartLabel(status: string | undefined): string {
  const s = (status ?? '').toLowerCase()
  if (s === 'ok' || s === 'passed') return 'Healthy'
  if (!s || s === 'unknown') return 'Not reported'
  return status ?? ''
}

// NVMe data units are 1000 blocks of 512 bytes.
const dataUnits = (units: number): string => formatBytes(units * 512_000)

const num = (v: number | null | undefined): string | null =>
  v === null || v === undefined ? null : v.toLocaleString()

const COLUMNS: Column<Drive>[] = [
  {
    key: 'name',
    title: 'Drive',
    render: (d) => (
      <span className="cell-strong">{text(d.name) ?? text(d.vendor) ?? d.device}</span>
    ),
    tip: (d) => d.name,
    sort: (a, b) => (a.name || '').localeCompare(b.name || '')
  },
  { key: 'type', title: 'Type', width: 120, render: (d) => text(d.type) ?? '—' },
  { key: 'iface', title: 'Interface', width: 120, render: (d) => text(d.interfaceType) ?? '—' },
  {
    key: 'size',
    title: 'Capacity',
    width: 110,
    numeric: true,
    render: (d) => formatBytes(d.size, 0),
    sort: (a, b) => a.size - b.size
  },
  {
    key: 'temp',
    title: 'Temp',
    width: 80,
    numeric: true,
    render: (d) => {
      const t = d.temperature ?? d.smartData?.temperature?.current
      return t != null ? formatTemp(t) : '—'
    }
  },
  {
    key: 'smart',
    title: 'Health',
    width: 140,
    render: (d) => <Badge tone={smartTone(d.smartStatus)}>{smartLabel(d.smartStatus)}</Badge>
  }
]

function driveDetail(d: Drive): React.JSX.Element {
  const smart = d.smartData
  const nvme = smart?.nvme_smart_health_information_log
  const items: Prop[] = [
    { label: 'Model', value: text(d.name) },
    { label: 'Vendor', value: text(d.vendor) },
    { label: 'Device', value: text(d.device), mono: true },
    { label: 'Firmware', value: text(d.firmwareRevision), mono: true },
    { label: 'Serial number', value: text(d.serialNum), mono: true, copy: true },
    { label: 'Model family', value: text(smart?.model_family) },
    { label: 'TRIM', value: yesNo(smart?.trim?.supported) },
    {
      label: 'Power-on time',
      value: smart?.power_on_time?.hours != null ? formatHours(smart.power_on_time.hours) : null
    },
    { label: 'Power cycles', value: num(smart?.power_cycle_count) },
    {
      label: 'Wear',
      value: nvme?.percentage_used != null ? `${nvme.percentage_used}% used` : null,
      hint: 'Share of rated endurance consumed'
    },
    {
      label: 'Available spare',
      value: nvme?.available_spare != null ? `${nvme.available_spare}%` : null
    },
    {
      label: 'Spare threshold',
      value: nvme?.available_spare_threshold != null ? `${nvme.available_spare_threshold}%` : null
    },
    { label: 'Critical warning', value: num(nvme?.critical_warning) },
    { label: 'Media errors', value: num(nvme?.media_errors) },
    { label: 'Unsafe shutdowns', value: num(nvme?.unsafe_shutdowns) },
    { label: 'Error log entries', value: num(nvme?.num_err_log_entries) },
    {
      label: 'Data read',
      value: nvme?.data_units_read != null ? dataUnits(nvme.data_units_read) : null
    },
    {
      label: 'Data written',
      value: nvme?.data_units_written != null ? dataUnits(nvme.data_units_written) : null
    },
    { label: 'Host reads', value: num(nvme?.host_reads) },
    { label: 'Host writes', value: num(nvme?.host_writes) },
    {
      label: 'Controller busy',
      value: nvme?.controller_busy_time != null ? `${num(nvme.controller_busy_time)} min` : null
    },
    { label: 'Bytes per sector', value: num(d.bytesPerSector) },
    { label: 'Total sectors', value: num(d.totalSectors) },
    { label: 'Cylinders', value: num(d.totalCylinders) },
    { label: 'Heads', value: num(d.totalHeads) },
    { label: 'Tracks', value: num(d.totalTracks) }
  ]
  return <Props items={items} />
}

function Throughput(): React.JSX.Element {
  const live = useLiveStats()
  const h = useLiveHistory()
  const d = live?.disks
  const supported = !d || d.readBytes !== null || d.writeBytes !== null
  return (
    <Section title="Activity">
      <Panel
        title="Throughput"
        aside={
          supported ? (
            <div className="chart-legend">
              <KeyRow color="var(--series-1)" label="Read" value={formatSpeed(d?.readBytes)} />
              <KeyRow color="var(--series-2)" label="Write" value={formatSpeed(d?.writeBytes)} />
            </div>
          ) : (
            <span className="muted">Not reported on this platform</span>
          )
        }
        pad
      >
        <TimeSeries
          label="Disk throughput"
          t={h.t}
          series={[
            { label: 'Read', values: h.diskRead, color: 'series-1' },
            { label: 'Write', values: h.diskWrite, color: 'series-2' }
          ]}
          yFloor={1024 * 1024}
          height={180}
          format={formatSpeed}
          axisFormat={(v) => formatBytes(v, 0)}
          bytes
        />
      </Panel>
      <Facts
        items={[
          {
            label: 'Read operations',
            value: d?.readOps != null ? `${Math.round(d.readOps)}/s` : '—'
          },
          {
            label: 'Write operations',
            value: d?.writeOps != null ? `${Math.round(d.writeOps)}/s` : '—'
          },
          { label: 'Operations since boot', value: formatCount(d?.totalOps) }
        ]}
      />
    </Section>
  )
}

function Volumes({ showSystem }: { showSystem: boolean }): React.JSX.Element {
  const live = useLiveStats()
  const all = live?.fsSize
  const volumes = useMemo(() => visibleVolumes(all ?? [], showSystem), [all, showSystem])
  return (
    <Section
      title="Volumes"
      desc={all ? `${volumes.length} of ${all.length} shown` : undefined}
      aside={
        <>
          <span>System volumes</span>
          <Switch
            label="Show system volumes"
            checked={showSystem}
            onChange={(v) => void sysapi.setSettings({ showSystemDrives: v })}
          />
        </>
      }
    >
      <Panel>
        <VolumesTable volumes={volumes} />
      </Panel>
    </Section>
  )
}

export default function StorageDevices({
  info,
  settings
}: {
  info: StaticInfo
  settings: AppSettings | null
}): React.JSX.Element {
  const drives = info.diskLayout ?? []
  const physical = drives.filter((d) => !/disk image|virtual/i.test(`${d.type} ${d.name}`))
  const capacity = physical.reduce((sum, d) => sum + (d.size || 0), 0)
  const healthy = drives.filter((d) => smartTone(d.smartStatus) === 'good').length

  return (
    <Page>
      <Hero
        title={capacity ? `${formatBytes(capacity, 0)} storage` : 'Storage'}
        sub={joinParts(
          plural(physical.length, 'physical drive'),
          drives.length > physical.length
            ? plural(drives.length - physical.length, 'virtual disk')
            : null,
          healthy ? `${healthy} reporting healthy` : null
        )}
      />
      <Throughput />
      <Volumes showSystem={settings?.showSystemDrives ?? false} />
      <Section title="Drives" desc="Select a drive for SMART and geometry details">
        <Panel>
          <DataTable
            label="Drives"
            rows={drives}
            columns={COLUMNS}
            rowKey={(d, i) => d.serialNum || d.device || i}
            detail={driveDetail}
            empty="No physical drives reported"
          />
        </Panel>
      </Section>
    </Page>
  )
}
