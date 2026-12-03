import { memo } from 'react'
import type { AppSettings, StaticInfo, SystemMeta } from '@shared/ipc'
import { useLiveStats } from '../../lib/live'
import { formatDuration, joinParts } from '../../lib/format'
import { LINKS, openLink } from '../../lib/links'
import { SystroniumMark } from '../ui/brand'

interface StatusBarProps {
  meta: SystemMeta | null
  staticInfo: StaticInfo | null
  settings: AppSettings | null
}

function osLabel(info: StaticInfo | null): string {
  const os = info?.osInfo
  if (!os) return ''
  const distro = os.distro || os.platform || ''
  const release = os.release && !distro.includes(os.release) ? ` ${os.release}` : ''
  return `${distro}${release}`.trim()
}

function sensorLabel(source: string | undefined): string {
  if (source === 'librehardwaremonitor') return 'LibreHardwareMonitor'
  if (source === 'acpi') return 'ACPI'
  return 'Base'
}

/**
 * Persistent facts along the bottom edge. Only this component reads the ticking
 * uptime, so it does not re-render anything else.
 */
function StatusBar({ meta, staticInfo, settings }: StatusBarProps): React.JSX.Element {
  const live = useLiveStats()
  const isWindows = meta?.platform === 'win32'
  const interval = settings ? `${settings.refreshMs / 1000} s` : ''

  return (
    <footer className="statusbar">
      <span className="sb-item" title="Live telemetry">
        <span className="live-dot" data-live={Boolean(live)} aria-hidden="true" />
        {live ? `Live · every ${interval}` : 'Connecting…'}
      </span>
      <span className="sb-item truncate">
        {joinParts(staticInfo?.osInfo?.hostname, osLabel(staticInfo))}
      </span>
      <span className="sb-spacer" />
      {live ? (
        <span className="sb-item">
          Uptime <b>{formatDuration(live.uptime)}</b>
        </span>
      ) : null}
      {isWindows ? (
        <span className="sb-item sb-optional" title="Hardware sensor provider">
          Sensors <b>{sensorLabel(live?.sensors.source)}</b>
        </span>
      ) : null}
      {isWindows ? (
        <span className="sb-item sb-optional">
          <b>{meta?.isElevated ? 'Administrator' : 'Standard user'}</b>
        </span>
      ) : null}
      {meta ? (
        <span className="sb-item sb-optional">
          SysPeek {meta.appVersion} · {meta.arch}
        </span>
      ) : null}
      <span className="sb-divider sb-optional" aria-hidden="true" />
      <button
        type="button"
        className="sb-item sb-link sb-optional"
        title="Hardware and OS data is collected with the systeminformation library"
        onClick={() => openLink(LINKS.systeminformation)}
      >
        Data by <b>systeminformation</b>
      </button>
      <button
        type="button"
        className="sb-item sb-link"
        title="systronium.com"
        onClick={() => openLink(LINKS.systronium)}
      >
        Powered by
        <SystroniumMark height={11} />
        <b>Systronium Technologies</b>
      </button>
    </footer>
  )
}

export default memo(StatusBar)
