import type { StaticInfo } from '@shared/ipc'
import type { Systeminformation } from 'systeminformation'
import { Badge, Hero, Page, Panel, Props, Section } from '../ui/kit'
import { DataTable, type Column } from '../ui/DataTable'
import { joinParts, plural, text, yesNo, type Tone } from '../../lib/format'

type Printer = Systeminformation.PrinterData & {
  engine?: string
  engineVersion?: string
  portName?: string
}

function statusTone(status: string | undefined): Tone {
  const s = (status ?? '').toLowerCase()
  if (!s) return 'neutral'
  if (/error|offline|jam|stopped/.test(s)) return 'bad'
  if (/paused|low|paper|warn/.test(s)) return 'warn'
  if (/idle|ready|ok/.test(s)) return 'good'
  return 'info'
}

const COLUMNS: Column<Printer>[] = [
  {
    key: 'name',
    title: 'Printer',
    render: (p) => (
      <>
        <span className="cell-strong">{text(p.name) ?? text(p.model) ?? 'Unnamed printer'}</span>
        {p.default ? <span className="cell-sub">· default</span> : null}
      </>
    ),
    tip: (p) => p.name,
    sort: (a, b) => (a.name || '').localeCompare(b.name || '')
  },
  {
    key: 'model',
    title: 'Model',
    width: 220,
    render: (p) => <span className="is-muted">{text(p.model) ?? '—'}</span>,
    tip: (p) => p.model
  },
  { key: 'conn', title: 'Connection', width: 120, render: (p) => (p.local ? 'Local' : 'Network') },
  {
    key: 'status',
    title: 'Status',
    width: 130,
    render: (p) =>
      text(p.status) ? (
        <Badge tone={statusTone(p.status)}>{p.status}</Badge>
      ) : (
        <span className="is-muted">—</span>
      )
  }
]

function detail(p: Printer): React.JSX.Element {
  return (
    <Props
      items={[
        { label: 'Shared', value: yesNo(p.shared) },
        { label: 'Default printer', value: yesNo(p.default) },
        { label: 'Engine', value: joinParts(text(p.engine), text(p.engineVersion)) || null },
        { label: 'Printer ID', value: text(p.id), mono: true },
        {
          label: 'URI / port',
          value: text(p.uri || p.portName),
          mono: true,
          copy: true,
          full: true
        },
        { label: 'UUID', value: text(p.uuid), mono: true, copy: true, full: true }
      ]}
    />
  )
}

export default function Printers({ info }: { info: StaticInfo }): React.JSX.Element {
  const printers = (info.printer ?? []) as Printer[]
  const def = printers.find((p) => p.default)
  return (
    <Page>
      <Hero
        title="Printers"
        sub={joinParts(plural(printers.length, 'printer'), def ? `default: ${def.name}` : null)}
      />
      <Section title="Configured printers">
        <Panel>
          <DataTable
            label="Printers"
            rows={printers}
            columns={COLUMNS}
            rowKey={(p, i) => p.uuid || `${p.id}-${i}`}
            detail={detail}
            empty="No printers are configured"
          />
        </Panel>
      </Section>
    </Page>
  )
}
