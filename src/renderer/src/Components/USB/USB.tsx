import type { StaticInfo } from '@shared/ipc'
import type { Systeminformation } from 'systeminformation'
import { Hero, Page, Panel, Props, Section } from '../ui/kit'
import { DataTable, type Column } from '../ui/DataTable'
import { joinParts, plural, text, yesNo } from '../../lib/format'

type Device = Systeminformation.UsbData

const isHub = (d: Device): boolean => /hub/i.test(d.type || '') || /hub/i.test(d.name || '')

const COLUMNS: Column<Device>[] = [
  {
    key: 'name',
    title: 'Device',
    render: (d) => (
      <span className={isHub(d) ? 'is-muted' : 'cell-strong'}>
        {text(d.name) ?? 'Unnamed device'}
      </span>
    ),
    tip: (d) => d.name,
    sort: (a, b) => (a.name || '').localeCompare(b.name || '')
  },
  {
    key: 'vendor',
    title: 'Vendor',
    width: 200,
    render: (d) => (
      <span className="is-muted">{text(d.vendor) ?? text(d.manufacturer) ?? '—'}</span>
    ),
    tip: (d) => d.vendor || d.manufacturer,
    sort: (a, b) =>
      (a.vendor || a.manufacturer || '').localeCompare(b.vendor || b.manufacturer || '')
  },
  {
    key: 'type',
    title: 'Class',
    width: 150,
    render: (d) => <span className="is-muted">{text(d.type) ?? '—'}</span>,
    sort: (a, b) => (a.type || '').localeCompare(b.type || '')
  },
  {
    key: 'bus',
    title: 'Bus',
    width: 80,
    numeric: true,
    render: (d) => text(d.bus) ?? '—',
    sort: (a, b) => (a.bus ?? 0) - (b.bus ?? 0)
  },
  { key: 'removable', title: 'Removable', width: 110, render: (d) => yesNo(d.removable) ?? '—' }
]

function detail(d: Device): React.JSX.Element {
  return (
    <Props
      items={[
        { label: 'Manufacturer', value: text(d.manufacturer) },
        { label: 'Vendor', value: text(d.vendor) },
        { label: 'Maximum power', value: text(d.maxPower) },
        { label: 'ID', value: text(d.id), mono: true, copy: true },
        { label: 'Device ID', value: text(d.deviceId), mono: true, copy: true },
        { label: 'Serial number', value: text(d.serialNumber), mono: true, copy: true }
      ]}
    />
  )
}

export default function USB({ info }: { info: StaticInfo }): React.JSX.Element {
  const devices = info.usb ?? []
  const hubs = devices.filter(isHub).length
  return (
    <Page>
      <Hero
        title="USB"
        sub={joinParts(plural(devices.length - hubs, 'device'), hubs ? plural(hubs, 'hub') : null)}
      />
      <Section title="Devices">
        <Panel>
          <DataTable
            label="USB devices"
            rows={devices}
            columns={COLUMNS}
            rowKey={(d, i) => `${d.id}-${i}`}
            detail={detail}
            empty="No USB devices reported"
          />
        </Panel>
      </Section>
    </Page>
  )
}
