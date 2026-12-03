import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import type { AppSettings, ProcessInfo } from '@shared/ipc'
import { sysapi } from '../../lib/api'
import { formatBytes, formatClock, formatCount } from '../../lib/format'
import { DataTable, type Column } from '../ui/DataTable'
import { Hero, Loading, Page, Panel } from '../ui/kit'
import { Button, SearchField } from '../ui/controls'

const MIN_INTERVAL_MS = 3000

const COLUMNS: Column<ProcessInfo>[] = [
  {
    key: 'name',
    title: 'Process',
    render: (p) => <span className="cell-strong">{p.name || '—'}</span>,
    tip: (p) => p.command || p.name,
    sort: (a, b) => (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' })
  },
  {
    key: 'pid',
    title: 'PID',
    width: 84,
    numeric: true,
    render: (p) => <span className="is-muted">{p.pid}</span>,
    sort: (a, b) => a.pid - b.pid
  },
  {
    key: 'user',
    title: 'User',
    width: 140,
    render: (p) => <span className="is-muted">{p.user || 'system'}</span>,
    tip: (p) => p.user,
    sort: (a, b) => (a.user || '').localeCompare(b.user || '')
  },
  {
    key: 'state',
    title: 'State',
    width: 100,
    render: (p) => <span className="is-muted">{p.state || '—'}</span>,
    sort: (a, b) => (a.state || '').localeCompare(b.state || '')
  },
  {
    key: 'cpu',
    title: 'CPU',
    width: 84,
    numeric: true,
    render: (p) => `${p.cpu.toFixed(1)}%`,
    sort: (a, b) => a.cpu - b.cpu
  },
  {
    key: 'mem',
    title: 'Memory',
    width: 104,
    numeric: true,
    // systeminformation reports resident memory in KiB.
    render: (p) => formatBytes(p.memRss * 1024),
    sort: (a, b) => a.memRss - b.memRss
  },
  {
    key: 'memPct',
    title: 'Mem %',
    width: 80,
    numeric: true,
    render: (p) => <span className="is-muted">{p.mem.toFixed(1)}%</span>,
    sort: (a, b) => a.mem - b.mem
  }
]

export default function Processes({
  settings
}: {
  settings: AppSettings | null
}): React.JSX.Element {
  const [list, setList] = useState<ProcessInfo[] | null>(null)
  const [total, setTotal] = useState(0)
  const [updatedAt, setUpdatedAt] = useState<number | null>(null)
  const [paused, setPaused] = useState(false)
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query)
  const interval = Math.max(settings?.refreshMs ?? 2000, MIN_INTERVAL_MS)

  // Enumerating processes is the most expensive probe, so it runs only while
  // this page is open and not paused.
  useEffect(() => {
    if (paused) return
    let active = true
    const load = (): void => {
      sysapi
        .getProcesses()
        .then((snap) => {
          if (!active) return
          setList(snap.list)
          setTotal(snap.all)
          setUpdatedAt(Date.now())
        })
        .catch(() => {})
    }
    load()
    const id = window.setInterval(load, interval)
    return () => {
      active = false
      window.clearInterval(id)
    }
  }, [interval, paused])

  const filtered = useMemo(() => {
    const rows = list ?? []
    const q = deferredQuery.trim().toLowerCase()
    if (!q) return rows
    return rows.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.command.toLowerCase().includes(q) ||
        p.user.toLowerCase().includes(q) ||
        String(p.pid).includes(q)
    )
  }, [list, deferredQuery])

  return (
    <Page>
      <Hero
        title="Processes"
        sub={
          list
            ? `${formatCount(total)} running · the ${formatCount(list.length)} busiest are listed`
            : 'Reading the process table…'
        }
      />
      <Panel>
        <div className="table-tools">
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Filter by name, command, user or PID"
          />
          <span className="grow" />
          <span className="num">
            {list ? `${formatCount(filtered.length)} shown` : ''}
            {updatedAt ? ` · ${paused ? 'Paused at' : 'Updated'} ${formatClock(updatedAt)}` : ''}
          </span>
          <Button
            size="sm"
            icon={paused ? 'play' : 'pause'}
            onClick={() => setPaused((p) => !p)}
            aria-pressed={paused}
          >
            {paused ? 'Resume' : 'Pause'}
          </Button>
        </div>
        {list ? (
          <DataTable
            label="Processes"
            rows={filtered}
            columns={COLUMNS}
            rowKey={(p) => p.pid}
            defaultSort={{ key: 'cpu', dir: 'desc' }}
            maxHeight="calc(100vh - 290px)"
            empty={query ? 'No process matches the filter' : 'No processes reported'}
          />
        ) : (
          <Loading label="Reading processes…" />
        )}
      </Panel>
    </Page>
  )
}
