import type { StaticInfo } from '@shared/ipc'
import type { Systeminformation } from 'systeminformation'
import { Badge, Facts, Grid, Hero, Meter, Page, Panel, Props, Section, SegBar } from '../ui/kit'
import { DataTable, type Column } from '../ui/DataTable'
import { formatBytes, formatPercent, joinParts, plural, text, yesNo } from '../../lib/format'
import { memoryInUse, memoryPercent, useLiveHistory, useLiveStats } from '../../lib/live'
import TimeSeries from '../Charts/TimeSeries'

type Module = Systeminformation.MemLayoutData

const pct = (v: number): string => `${v.toFixed(1)}%`

const MODULE_COLUMNS: Column<Module>[] = [
  {
    key: 'bank',
    title: 'Slot',
    width: 180,
    render: (m) => <span className="cell-strong">{text(m.bank) ?? '—'}</span>,
    sort: (a, b) => (a.bank || '').localeCompare(b.bank || '', undefined, { numeric: true })
  },
  {
    key: 'size',
    title: 'Size',
    width: 100,
    numeric: true,
    render: (m) => formatBytes(m.size, 0),
    sort: (a, b) => a.size - b.size
  },
  { key: 'type', title: 'Type', width: 110, render: (m) => text(m.type) ?? '—' },
  {
    key: 'speed',
    title: 'Speed',
    width: 110,
    numeric: true,
    render: (m) => (m.clockSpeed ? `${m.clockSpeed} MHz` : '—'),
    sort: (a, b) => (a.clockSpeed ?? 0) - (b.clockSpeed ?? 0)
  },
  {
    key: 'maker',
    title: 'Manufacturer',
    render: (m) => <span className="is-muted">{text(m.manufacturer) ?? '—'}</span>,
    tip: (m) => m.manufacturer
  },
  {
    key: 'part',
    title: 'Part number',
    width: 200,
    render: (m) => <span className="mono is-muted">{text(m.partNum) ?? '—'}</span>,
    tip: (m) => m.partNum
  }
]

function moduleDetail(m: Module): React.JSX.Element {
  const range =
    m.voltageMin == null && m.voltageMax == null
      ? null
      : `${m.voltageMin ?? '?'} – ${m.voltageMax ?? '?'} V`
  return (
    <Props
      items={[
        { label: 'Form factor', value: text(m.formFactor) },
        { label: 'ECC', value: yesNo(m.ecc) },
        {
          label: 'Configured voltage',
          value: m.voltageConfigured ? `${m.voltageConfigured} V` : null
        },
        { label: 'Voltage range', value: range },
        { label: 'Part number', value: text(m.partNum), mono: true, copy: true },
        { label: 'Serial number', value: text(m.serialNum), mono: true, copy: true }
      ]}
    />
  )
}

function LiveUsage(): React.JSX.Element {
  const live = useLiveStats()
  const h = useLiveHistory()
  const mem = live?.mem
  const total = mem?.total ?? 0
  const inUse = mem ? memoryInUse(mem) : 0
  const cached = mem ? Math.max(0, mem.used - inUse) : 0
  const free = Math.max(0, total - inUse - cached)

  return (
    <Section title="Usage">
      <Grid cols="wide-left">
        <Panel
          title="History"
          aside={<span className="muted num">{live ? pct(memoryPercent(live)) : ''}</span>}
          pad
        >
          <TimeSeries
            label="Memory in use"
            t={h.t}
            series={[{ label: 'In use', values: h.mem, color: 'series-1' }]}
            yMax={100}
            height={180}
            format={pct}
            axisFormat={(v) => `${v.toFixed(0)}%`}
          />
        </Panel>
        <Panel title="Composition" pad>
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
            ) : (
              <span className="muted">No swap in use</span>
            )}
          </div>
        </Panel>
      </Grid>
    </Section>
  )
}

export default function MemoryInfo({ info }: { info: StaticInfo }): React.JSX.Element {
  const live = useLiveStats()
  const mem = info.mem
  const modules = info.memLayout ?? []
  const installed = modules.reduce((sum, m) => sum + (m.size || 0), 0)
  const types = [...new Set(modules.map((m) => text(m.type)).filter(Boolean))]
  const speeds = [...new Set(modules.map((m) => m.clockSpeed).filter(Boolean))]
  const allEcc = modules.length > 0 && modules.every((m) => m.ecc === true)
  const total = live?.mem.total || mem?.total || 0

  return (
    <Page>
      <Hero
        title={`${formatBytes(installed || total, 0)} memory`}
        sub={joinParts(
          modules.length ? plural(modules.length, 'module') : null,
          types.join(', '),
          speeds.length ? `${speeds.join(', ')} MHz` : null
        )}
        aside={allEcc ? <Badge tone="good">ECC</Badge> : null}
      />
      <Facts
        items={[
          { label: 'In use', value: live ? formatPercent(memoryPercent(live), 1) : '—' },
          { label: 'Used by apps', value: live ? formatBytes(memoryInUse(live.mem)) : '—' },
          { label: 'Available', value: live ? formatBytes(live.mem.available) : '—' },
          { label: 'Swap used', value: live ? formatBytes(live.mem.swapused) : '—' }
        ]}
      />

      <LiveUsage />

      <Section title="Modules" desc={modules.length ? plural(modules.length, 'module') : undefined}>
        <Panel>
          <DataTable
            label="Memory modules"
            rows={modules}
            columns={MODULE_COLUMNS}
            rowKey={(m, i) => `${m.bank}-${i}`}
            detail={moduleDetail}
            empty="Module details are not available on this system"
          />
        </Panel>
      </Section>

      <Section title="Kernel accounting" desc="Snapshot taken at launch">
        <Panel>
          <Props
            cols={3}
            items={[
              { label: 'Total', value: formatBytes(mem?.total) },
              { label: 'Free', value: mem ? formatBytes(mem.free) : null },
              { label: 'Active', value: mem ? formatBytes(mem.active) : null },
              { label: 'Buffers', value: mem?.buffers ? formatBytes(mem.buffers) : null },
              { label: 'Cached', value: mem?.cached ? formatBytes(mem.cached) : null },
              {
                label: 'Buffers and cache',
                value: mem?.buffcache ? formatBytes(mem.buffcache) : null
              },
              {
                label: 'Slab',
                value: mem?.slab ? formatBytes(mem.slab) : null,
                hint: 'Kernel data structures'
              },
              {
                label: 'Reclaimable',
                value: mem?.reclaimable ? formatBytes(mem.reclaimable) : null,
                hint: 'Memory the system can free on demand'
              },
              {
                label: 'Writeback',
                value: mem?.writeback != null ? formatBytes(mem.writeback) : null
              },
              { label: 'Dirty', value: mem?.dirty != null ? formatBytes(mem.dirty) : null },
              { label: 'Swap total', value: mem?.swaptotal ? formatBytes(mem.swaptotal) : null }
            ]}
          />
        </Panel>
      </Section>
    </Page>
  )
}
