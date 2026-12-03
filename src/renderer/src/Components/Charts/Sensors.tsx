import type { SensorSnapshot } from '@shared/ipc'
import { Notice, Panel, Props, type Prop } from '../ui/kit'
import { formatTemp } from '../../lib/format'

function sourceLabel(source: SensorSnapshot['source']): string {
  if (source === 'librehardwaremonitor') return 'LibreHardwareMonitor'
  if (source === 'acpi') return 'ACPI thermal zone'
  return 'Built-in'
}

/**
 * Temperatures and fan speeds from the Windows sensor bridge. Returns a short
 * explanation instead when no sensor provider is available on Windows, and
 * nothing on platforms where the bridge does not run.
 */
export default function Sensors({
  sensors,
  platform
}: {
  sensors: SensorSnapshot | undefined
  platform: string | undefined
}): React.JSX.Element | null {
  const temps = sensors?.temps ?? []
  const fans = sensors?.fans ?? []

  if (temps.length > 0 || fans.length > 0) {
    const items: Prop[] = [
      ...temps.slice(0, 16).map((t) => ({ label: t.label, value: formatTemp(t.value) })),
      ...fans.map((f) => ({ label: f.label, value: `${f.rpm.toLocaleString()} RPM` }))
    ]
    return (
      <Panel title="Sensors" sub={sourceLabel(sensors?.source ?? 'none')}>
        <Props items={items} cols={3} />
      </Panel>
    )
  }

  if (platform === 'win32' && (sensors?.source ?? 'none') === 'none') {
    return (
      <Notice>
        Temperatures, fan speeds and package power need a sensor provider. Run{' '}
        <b>LibreHardwareMonitor</b> in the background, or relaunch SysPeek as administrator, and
        they will appear here.
      </Notice>
    )
  }
  return null
}
