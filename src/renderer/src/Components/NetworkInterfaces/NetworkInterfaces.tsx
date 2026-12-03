import { useMemo } from 'react'
import type { StaticInfo } from '@shared/ipc'
import type { Systeminformation } from 'systeminformation'
import { useLiveHistory, useLiveStats } from '../../lib/live'
import {
  formatBytes,
  formatSpeed,
  joinParts,
  plural,
  text,
  yesNo,
  type Tone
} from '../../lib/format'
import { Badge, Facts, Hero, KeyRow, Page, Panel, Props, Section } from '../ui/kit'
import { DataTable, type Column } from '../ui/DataTable'
import TimeSeries from '../Charts/TimeSeries'

type Iface = Systeminformation.NetworkInterfacesData

function linkSpeed(speed: number | null | undefined): string | null {
  if (speed == null || speed <= 0) return null
  if (speed >= 1000) return `${(speed / 1000).toFixed(speed % 1000 === 0 ? 0 : 1)} Gbit/s`
  return `${speed} Mbit/s`
}

function stateTone(state: string | undefined): Tone {
  if (state === 'up') return 'good'
  if (state === 'down') return 'neutral'
  return 'neutral'
}

const COLUMNS: Column<Iface>[] = [
  {
    key: 'iface',
    title: 'Interface',
    render: (i) => (
      <>
        <span className="cell-strong">{i.iface}</span>
        {i.ifaceName && i.ifaceName !== i.iface ? (
          <span className="cell-sub">{i.ifaceName}</span>
        ) : null}
        {i.default ? <span className="cell-sub">· default</span> : null}
      </>
    ),
    tip: (i) => i.ifaceName || i.iface,
    sort: (a, b) => a.iface.localeCompare(b.iface)
  },
  {
    key: 'state',
    title: 'State',
    width: 110,
    render: (i) => (
      <Badge tone={stateTone(i.operstate)}>
        {i.operstate === 'up'
          ? 'Up'
          : i.operstate === 'down'
            ? 'Down'
            : (text(i.operstate) ?? 'Unknown')}
      </Badge>
    ),
    sort: (a, b) => (a.operstate || '').localeCompare(b.operstate || '')
  },
  {
    key: 'type',
    title: 'Type',
    width: 110,
    render: (i) => <span className="is-muted">{text(i.type) ?? (i.virtual ? 'virtual' : '—')}</span>
  },
  {
    key: 'ip4',
    title: 'IPv4',
    width: 150,
    render: (i) => <span className="mono">{text(i.ip4) ?? '—'}</span>,
    sort: (a, b) => (a.ip4 || '~').localeCompare(b.ip4 || '~', undefined, { numeric: true })
  },
  {
    key: 'mac',
    title: 'MAC address',
    width: 170,
    render: (i) => <span className="mono is-muted">{text(i.mac) ?? '—'}</span>
  },
  {
    key: 'speed',
    title: 'Link',
    width: 110,
    numeric: true,
    render: (i) => linkSpeed(i.speed) ?? '—',
    sort: (a, b) => (a.speed ?? 0) - (b.speed ?? 0)
  }
]

function ifaceDetail(i: Iface): React.JSX.Element {
  return (
    <Props
      items={[
        { label: 'IPv4 address', value: text(i.ip4), mono: true, copy: true },
        { label: 'IPv4 subnet', value: text(i.ip4subnet), mono: true },
        { label: 'IPv6 address', value: text(i.ip6), mono: true, copy: true },
        { label: 'IPv6 subnet', value: text(i.ip6subnet), mono: true },
        { label: 'MAC address', value: text(i.mac), mono: true, copy: true },
        { label: 'DHCP', value: yesNo(i.dhcp) },
        { label: 'DNS suffix', value: text(i.dnsSuffix) },
        { label: 'MTU', value: i.mtu ? `${i.mtu} bytes` : null },
        { label: 'Duplex', value: text(i.duplex) },
        { label: 'Link speed', value: linkSpeed(i.speed) },
        { label: 'Internal', value: yesNo(i.internal), hint: 'Loopback or host-only adapter' },
        { label: 'Virtual', value: yesNo(i.virtual) },
        { label: 'Carrier changes', value: i.carrierChanges ? String(i.carrierChanges) : null },
        { label: '802.1X state', value: text(i.ieee8021xState) },
        { label: '802.1X auth', value: text(i.ieee8021xAuth) }
      ]}
    />
  )
}

function Throughput(): React.JSX.Element {
  const live = useLiveStats()
  const h = useLiveHistory()
  const n = live?.net
  return (
    <Section title="Activity" desc={n?.iface ? `Measured on ${n.iface}` : undefined}>
      <Panel
        title="Throughput"
        aside={
          <div className="chart-legend">
            <KeyRow color="var(--series-1)" label="Download" value={formatSpeed(n?.rx ?? 0)} />
            <KeyRow color="var(--series-2)" label="Upload" value={formatSpeed(n?.tx ?? 0)} />
          </div>
        }
        pad
      >
        <TimeSeries
          label="Network throughput"
          t={h.t}
          series={[
            { label: 'Download', values: h.rx, color: 'series-1' },
            { label: 'Upload', values: h.tx, color: 'series-2' }
          ]}
          yFloor={128 * 1024}
          height={180}
          format={formatSpeed}
          axisFormat={(v) => formatBytes(v, 0)}
          bytes
        />
      </Panel>
    </Section>
  )
}

export default function NetworkInterfaces({ info }: { info: StaticInfo }): React.JSX.Element {
  const live = useLiveStats()
  const interfaces = useMemo(() => {
    const rank = (i: Iface): number =>
      (i.default ? 4 : 0) + (i.operstate === 'up' ? 2 : 0) + (i.ip4 ? 1 : 0)
    return [...(info.networkInterfaces ?? [])].sort((a, b) => rank(b) - rank(a))
  }, [info.networkInterfaces])
  const def =
    interfaces.find((i) => i.default) ??
    interfaces.find((i) => i.iface === info.networkInterfaceDefault)
  const up = interfaces.filter((i) => i.operstate === 'up').length

  return (
    <Page>
      <Hero
        title={def ? (text(def.ifaceName) ?? def.iface) : 'Network'}
        sub={joinParts(
          def?.ip4,
          info.networkGatewayDefault ? `gateway ${info.networkGatewayDefault}` : null,
          linkSpeed(def?.speed)
        )}
        aside={
          def ? (
            <Badge tone={stateTone(def.operstate)}>
              {def.operstate === 'up' ? 'Connected' : 'Disconnected'}
            </Badge>
          ) : null
        }
      />
      <Facts
        items={[
          { label: 'Interfaces', value: `${up} up of ${interfaces.length}` },
          { label: 'Default gateway', value: text(info.networkGatewayDefault) ?? '—' },
          { label: 'Received since boot', value: live ? formatBytes(live.net.rxTotal) : '—' },
          { label: 'Sent since boot', value: live ? formatBytes(live.net.txTotal) : '—' }
        ]}
      />
      <Throughput />
      <Section title="Interfaces" desc={plural(interfaces.length, 'adapter')}>
        <Panel>
          <DataTable
            label="Network interfaces"
            rows={interfaces}
            columns={COLUMNS}
            rowKey={(i, idx) => `${i.iface}-${idx}`}
            detail={ifaceDetail}
            empty="No network interfaces reported"
          />
        </Panel>
      </Section>
    </Page>
  )
}
