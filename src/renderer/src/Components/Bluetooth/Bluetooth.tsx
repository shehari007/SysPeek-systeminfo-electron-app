import type { StaticInfo } from '@shared/ipc'
import type { Systeminformation } from 'systeminformation'
import { Badge, Hero, MiniBar, Page, Panel, Props, Section } from '../ui/kit'
import { DataTable, type Column } from '../ui/DataTable'
import { joinParts, plural, text } from '../../lib/format'

type Device = Systeminformation.BluetoothDeviceData

const hasBattery = (d: Device): boolean =>
  typeof d.batteryPercent === 'number' && d.batteryPercent >= 0

const COLUMNS: Column<Device>[] = [
  {
    key: 'name',
    title: 'Device',
    render: (d) => <span className="cell-strong">{text(d.name) ?? 'Unnamed device'}</span>,
    tip: (d) => d.name,
    sort: (a, b) => (a.name || '').localeCompare(b.name || '')
  },
  {
    key: 'type',
    title: 'Type',
    width: 150,
    render: (d) => <span className="is-muted">{text(d.type) ?? '—'}</span>
  },
  {
    key: 'maker',
    title: 'Manufacturer',
    width: 180,
    render: (d) => <span className="is-muted">{text(d.manufacturer) ?? '—'}</span>
  },
  {
    key: 'battery',
    title: 'Battery',
    width: 160,
    numeric: true,
    render: (d) =>
      hasBattery(d) ? (
        <div className="table-bar">
          <MiniBar percent={d.batteryPercent} tone={d.batteryPercent <= 15 ? 'warn' : undefined} />
          <span style={{ width: 40 }}>{d.batteryPercent}%</span>
        </div>
      ) : (
        <span className="is-muted">—</span>
      ),
    sort: (a, b) => (a.batteryPercent ?? -1) - (b.batteryPercent ?? -1)
  },
  {
    key: 'status',
    title: 'Status',
    width: 130,
    render: (d) => (
      <Badge tone={d.connected ? 'good' : 'neutral'}>{d.connected ? 'Connected' : 'Paired'}</Badge>
    ),
    sort: (a, b) => Number(b.connected) - Number(a.connected)
  }
]

function detail(d: Device): React.JSX.Element {
  return (
    <Props
      items={[
        { label: 'Device address', value: text(d.macDevice), mono: true, copy: true },
        { label: 'Host address', value: text(d.macHost), mono: true, copy: true },
        { label: 'Device', value: text(d.device), mono: true, copy: true, full: true }
      ]}
    />
  )
}

export default function Bluetooth({ info }: { info: StaticInfo }): React.JSX.Element {
  const devices = info.bluetoothDevices ?? []
  const connected = devices.filter((d) => d.connected).length
  return (
    <Page>
      <Hero
        title="Bluetooth"
        sub={joinParts(plural(devices.length, 'paired device'), `${connected} connected`)}
      />
      <Section title="Devices">
        <Panel>
          <DataTable
            label="Bluetooth devices"
            rows={devices}
            columns={COLUMNS}
            rowKey={(d, i) => `${d.macDevice || d.name}-${i}`}
            defaultSort={{ key: 'status', dir: 'asc' }}
            detail={detail}
            empty="No paired Bluetooth devices"
          />
        </Panel>
      </Section>
    </Page>
  )
}
