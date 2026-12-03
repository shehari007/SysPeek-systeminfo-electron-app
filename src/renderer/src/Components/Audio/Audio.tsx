import type { StaticInfo } from '@shared/ipc'
import type { Systeminformation } from 'systeminformation'
import { Badge, Hero, Page, Panel, Props, Section, type Prop } from '../ui/kit'
import { DataTable, type Column } from '../ui/DataTable'
import { joinParts, plural, text, yesNo, type Tone } from '../../lib/format'

type Device = Systeminformation.AudioData

function direction(d: Device): string {
  const t = (d.type ?? '').toLowerCase()
  const input = d.in || t.includes('input') || t.includes('microphone')
  const output = d.out || t.includes('output') || t.includes('speaker')
  if (input && output) return 'Input and output'
  if (output) return 'Output'
  if (input) return 'Input'
  return '—'
}

function statusTone(status: string | undefined): Tone {
  const s = (status ?? '').toLowerCase()
  if (s.includes('online') || s === 'ok' || s.includes('active')) return 'good'
  if (s.includes('error') || s.includes('offline') || s.includes('disabled')) return 'bad'
  return 'neutral'
}

const COLUMNS: Column<Device>[] = [
  {
    key: 'name',
    title: 'Device',
    render: (d) => (
      <>
        <span className="cell-strong">{text(d.name) ?? 'Unnamed device'}</span>
        {d.default ? <span className="cell-sub">· default</span> : null}
      </>
    ),
    tip: (d) => d.name,
    sort: (a, b) => (a.name || '').localeCompare(b.name || '')
  },
  {
    key: 'dir',
    title: 'Direction',
    width: 150,
    render: (d) => direction(d),
    sort: (a, b) => direction(a).localeCompare(direction(b))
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
    width: 200,
    render: (d) => <span className="is-muted">{text(d.manufacturer) ?? '—'}</span>,
    tip: (d) => d.manufacturer
  },
  {
    key: 'status',
    title: 'Status',
    width: 120,
    render: (d) =>
      text(d.status) ? (
        <Badge tone={statusTone(d.status)}>{d.status}</Badge>
      ) : (
        <span className="is-muted">—</span>
      )
  }
]

function detail(d: Device): React.JSX.Element {
  const items: Prop[] = [
    { label: 'Name', value: text(d.name) },
    { label: 'Manufacturer', value: text(d.manufacturer) },
    { label: 'Type', value: text(d.type) },
    { label: 'Direction', value: direction(d) },
    { label: 'Default device', value: yesNo(d.default) },
    { label: 'Channel', value: text(d.channel) },
    { label: 'Revision', value: text(d.revision), mono: true },
    { label: 'Driver', value: text(d.driver), mono: true, copy: true },
    { label: 'Device ID', value: text(d.id), mono: true, copy: true, full: true }
  ]
  return <Props items={items} />
}

export default function Audio({ info }: { info: StaticInfo }): React.JSX.Element {
  const devices = info.audio ?? []
  const outputs = devices.filter((d) => direction(d).includes('utput')).length
  const inputs = devices.filter((d) => direction(d).toLowerCase().includes('input')).length
  const def = devices.find((d) => d.default)

  return (
    <Page>
      <Hero
        title="Audio"
        sub={joinParts(
          plural(devices.length, 'device'),
          `${outputs} output`,
          `${inputs} input`,
          def ? `default: ${def.name}` : null
        )}
      />
      <Section title="Devices">
        <Panel>
          <DataTable
            label="Audio devices"
            rows={devices}
            columns={COLUMNS}
            rowKey={(d, i) => `${d.id ?? d.name}-${i}`}
            detail={detail}
            empty="No audio devices reported"
          />
        </Panel>
      </Section>
    </Page>
  )
}
