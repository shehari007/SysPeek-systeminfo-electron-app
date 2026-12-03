import { useCallback, useEffect, useState } from 'react'
import type { WifiNetwork } from '@shared/ipc'
import { sysapi } from '../../lib/api'
import { formatClock, joinParts, plural, text } from '../../lib/format'
import { Empty, Hero, Loading, MiniBar, Notice, Page, Panel, Props } from '../ui/kit'
import { DataTable, type Column } from '../ui/DataTable'
import { Button } from '../ui/controls'

function isRedacted(n: WifiNetwork): boolean {
  return n.ssid === '<redacted>' || n.ssid === '<hidden>'
}

function networkName(n: WifiNetwork): string {
  if (!n.ssid) return 'Hidden network'
  if (isRedacted(n)) return n.bssid ? `Private (${n.bssid.slice(0, 8)}…)` : 'Private network'
  return n.ssid
}

function band(frequency: number): string {
  if (!frequency) return '—'
  if (frequency >= 5925) return '6 GHz'
  if (frequency >= 5000) return '5 GHz'
  if (frequency >= 2400) return '2.4 GHz'
  return `${frequency} MHz`
}

const COLUMNS: Column<WifiNetwork>[] = [
  {
    key: 'ssid',
    title: 'Network',
    render: (n) => (
      <span className={isRedacted(n) ? 'is-muted' : 'cell-strong'}>{networkName(n)}</span>
    ),
    sort: (a, b) => networkName(a).localeCompare(networkName(b))
  },
  {
    key: 'quality',
    title: 'Signal',
    width: 180,
    numeric: true,
    render: (n) =>
      typeof n.quality === 'number' ? (
        <div className="table-bar">
          <MiniBar percent={n.quality} tone={n.quality < 30 ? 'warn' : undefined} />
          <span style={{ width: 40 }}>{n.quality}%</span>
        </div>
      ) : (
        <span className="is-muted">—</span>
      ),
    sort: (a, b) => (a.quality ?? -1) - (b.quality ?? -1)
  },
  {
    key: 'level',
    title: 'Strength',
    width: 100,
    numeric: true,
    render: (n) => <span className="is-muted">{n.signalLevel ? `${n.signalLevel} dBm` : '—'}</span>,
    sort: (a, b) => (a.signalLevel ?? -999) - (b.signalLevel ?? -999)
  },
  {
    key: 'band',
    title: 'Band',
    width: 90,
    render: (n) => band(n.frequency),
    sort: (a, b) => a.frequency - b.frequency
  },
  {
    key: 'channel',
    title: 'Channel',
    width: 90,
    numeric: true,
    render: (n) => n.channel || '—',
    sort: (a, b) => a.channel - b.channel
  },
  {
    key: 'security',
    title: 'Security',
    width: 170,
    render: (n) =>
      n.security?.length ? n.security.join(', ') : <span className="is-muted">Open</span>,
    tip: (n) => n.security?.join(', ')
  }
]

function detail(n: WifiNetwork): React.JSX.Element {
  return (
    <Props
      items={[
        { label: 'SSID', value: isRedacted(n) ? null : text(n.ssid) },
        { label: 'BSSID', value: text(n.bssid), mono: true, copy: true },
        { label: 'Mode', value: text(n.mode) },
        { label: 'Frequency', value: n.frequency ? `${n.frequency} MHz` : null },
        { label: 'WPA flags', value: n.wpaFlags?.length ? n.wpaFlags.join(', ') : null },
        { label: 'RSN flags', value: n.rsnFlags?.length ? n.rsnFlags.join(', ') : null }
      ]}
    />
  )
}

export default function WifiNetworks(): React.JSX.Element {
  const [networks, setNetworks] = useState<WifiNetwork[] | null>(null)
  const [scanning, setScanning] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [scannedAt, setScannedAt] = useState<number | null>(null)

  const load = useCallback((rescan: boolean, isActive: () => boolean = () => true) => {
    return sysapi
      .getWifiNetworks(rescan)
      .then((list) => {
        if (!isActive()) return
        setNetworks(list)
        setScannedAt(Date.now())
        setError(null)
      })
      .catch((err: unknown) => {
        if (isActive()) setError(err instanceof Error ? err.message : 'Scan failed')
      })
      .finally(() => {
        if (isActive()) setScanning(false)
      })
  }, [])

  // A recent scan is reused by the main process, so opening the page is cheap.
  useEffect(() => {
    let active = true
    void load(false, () => active)
    return () => {
      active = false
    }
  }, [load])

  const rescan = (): void => {
    setScanning(true)
    void load(true)
  }

  const redacted = networks?.some(isRedacted) ?? false
  const fiveGhz = networks?.filter((n) => n.frequency >= 5000).length ?? 0

  return (
    <Page>
      <Hero
        title="Wi-Fi"
        sub={
          networks
            ? joinParts(
                `${plural(networks.length, 'network')} in range`,
                networks.length ? `${fiveGhz} on 5 GHz or higher` : null,
                scannedAt ? `scanned ${formatClock(scannedAt)}` : null
              )
            : 'Scanning for networks…'
        }
        aside={
          <Button icon="refresh" onClick={rescan} disabled={scanning}>
            {scanning ? 'Scanning…' : 'Scan again'}
          </Button>
        }
      />
      {redacted ? (
        <Notice>
          <b>macOS hides network names</b> from apps that do not have Location Services access.
          Those networks are listed by the start of their hardware address (BSSID).
        </Notice>
      ) : null}
      {error ? (
        <Empty title="The Wi-Fi scan failed" desc={error} />
      ) : networks === null ? (
        <Loading label="Scanning for networks… this can take a few seconds" />
      ) : networks.length === 0 ? (
        <Empty
          title="No networks found"
          desc="Wi-Fi may be turned off, unsupported on this computer, or no network is in range."
        />
      ) : (
        <Panel>
          <DataTable
            label="Wi-Fi networks"
            rows={networks}
            columns={COLUMNS}
            rowKey={(n, i) => `${n.bssid || n.ssid}-${i}`}
            defaultSort={{ key: 'quality', dir: 'desc' }}
            detail={detail}
          />
        </Panel>
      )}
    </Page>
  )
}
