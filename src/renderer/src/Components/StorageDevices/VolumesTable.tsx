import type { FsVolume } from '@shared/ipc'
import { DataTable, type Column } from '../ui/DataTable'
import { MiniBar } from '../ui/kit'
import { formatBytes, loadTone } from '../../lib/format'

const COLUMNS: Column<FsVolume>[] = [
  {
    key: 'mount',
    title: 'Volume',
    render: (v) => <span className="cell-strong">{v.mount || v.fs}</span>,
    tip: (v) => (v.fs && v.fs !== v.mount ? `${v.mount} · ${v.fs}` : v.mount),
    sort: (a, b) => (a.mount || '').localeCompare(b.mount || '')
  },
  {
    key: 'type',
    title: 'Format',
    width: 110,
    render: (v) => <span className="is-muted">{v.type || '—'}</span>,
    sort: (a, b) => (a.type || '').localeCompare(b.type || '')
  },
  {
    key: 'size',
    title: 'Capacity',
    width: 110,
    numeric: true,
    render: (v) => formatBytes(v.size),
    sort: (a, b) => a.size - b.size
  },
  {
    key: 'used',
    title: 'Used',
    width: 110,
    numeric: true,
    render: (v) => formatBytes(v.used),
    sort: (a, b) => a.used - b.used
  },
  {
    key: 'free',
    title: 'Free',
    width: 110,
    numeric: true,
    render: (v) => formatBytes(v.available),
    sort: (a, b) => a.available - b.available
  },
  {
    key: 'use',
    title: 'Usage',
    width: 200,
    numeric: true,
    render: (v) => (
      <div className="table-bar">
        <MiniBar percent={v.use} tone={loadTone(v.use, 80, 90)} />
        <span style={{ width: 40 }}>{v.use.toFixed(0)}%</span>
      </div>
    ),
    sort: (a, b) => a.use - b.use
  }
]

export default function VolumesTable({ volumes }: { volumes: FsVolume[] }): React.JSX.Element {
  return (
    <DataTable
      label="Volumes"
      rows={volumes}
      columns={COLUMNS}
      rowKey={(v) => `${v.mount}|${v.fs}`}
      empty="No volumes reported yet"
    />
  )
}
