import type { StaticInfo } from '@shared/ipc'
import type { Systeminformation } from 'systeminformation'
import { Badge, Empty, Grid, Hero, Meter, Metric, Page, Panel, Props, Section } from '../ui/kit'
import {
  formatBytes,
  formatTemp,
  joinParts,
  loadTone,
  plural,
  tempTone,
  text,
  yesNo
} from '../../lib/format'
import { useLiveStats } from '../../lib/live'

type Gpu = Systeminformation.GraphicsControllerData

// VRAM fields from systeminformation are reported in MB.
function vram(mb: number | null | undefined): string | null {
  if (mb === null || mb === undefined || mb <= 0) return null
  return formatBytes(mb * 1024 * 1024, mb >= 1024 ? 1 : 0)
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

/** GPU load and temperature from the Windows sensor bridge, when available. */
function LiveGpu(): React.JSX.Element | null {
  const live = useLiveStats()
  const load = live?.sensors.gpuLoad ?? null
  const temp = live?.sensors.gpuTemp ?? null
  if (load === null && temp === null) return null
  return (
    <Section title="Activity">
      <Grid cols={2}>
        <Panel>
          <Metric
            label="GPU load"
            value={load !== null ? load.toFixed(0) : '—'}
            unit="%"
            sub="All engines"
            padded
          />
        </Panel>
        <Panel>
          <Metric
            label="GPU temperature"
            value={temp !== null ? Math.round(temp) : '—'}
            unit={temp !== null ? '°C' : undefined}
            sub={temp === null ? 'Needs LibreHardwareMonitor' : undefined}
            padded
          />
        </Panel>
      </Grid>
    </Section>
  )
}

function Telemetry({ gpu }: { gpu: Gpu }): React.JSX.Element | null {
  const meters: React.JSX.Element[] = []
  if (isNum(gpu.utilizationGpu)) {
    meters.push(
      <Meter
        key="util"
        label="Utilization"
        value={`${Math.round(gpu.utilizationGpu)}%`}
        percent={gpu.utilizationGpu}
        tone={loadTone(gpu.utilizationGpu)}
      />
    )
  }
  if (isNum(gpu.utilizationMemory)) {
    meters.push(
      <Meter
        key="mem"
        label="Memory controller"
        value={`${Math.round(gpu.utilizationMemory)}%`}
        percent={gpu.utilizationMemory}
        tone={loadTone(gpu.utilizationMemory)}
      />
    )
  }
  if (isNum(gpu.memoryUsed) && isNum(gpu.memoryTotal) && gpu.memoryTotal > 0) {
    const p = (gpu.memoryUsed / gpu.memoryTotal) * 100
    meters.push(
      <Meter
        key="vram"
        label="Video memory"
        value={`${vram(gpu.memoryUsed)} of ${vram(gpu.memoryTotal)}`}
        percent={p}
        tone={loadTone(p)}
      />
    )
  }
  if (isNum(gpu.temperatureGpu)) {
    meters.push(
      <Meter
        key="temp"
        label="Temperature"
        value={formatTemp(gpu.temperatureGpu)}
        percent={gpu.temperatureGpu}
        tone={tempTone(gpu.temperatureGpu)}
      />
    )
  }
  if (isNum(gpu.fanSpeed)) {
    meters.push(<Meter key="fan" label="Fan" value={`${gpu.fanSpeed}%`} percent={gpu.fanSpeed} />)
  }
  if (isNum(gpu.powerDraw) && isNum(gpu.powerLimit) && gpu.powerLimit > 0) {
    meters.push(
      <Meter
        key="power"
        label="Power"
        value={`${gpu.powerDraw} of ${gpu.powerLimit} W`}
        percent={(gpu.powerDraw / gpu.powerLimit) * 100}
      />
    )
  }
  if (meters.length === 0) return null
  return (
    <Panel title="Telemetry" sub="Reported by the driver at launch" pad>
      <div className="stack">{meters}</div>
    </Panel>
  )
}

export default function Graphics({ info }: { info: StaticInfo }): React.JSX.Element {
  const gpus = info.graphics?.controllers ?? []
  const vendors = [...new Set(gpus.map((g) => text(g.vendor)).filter(Boolean))] as string[]
  const totalVram = gpus.reduce((sum, g) => sum + (isNum(g.vram) ? g.vram : 0), 0)

  const title =
    gpus.length === 1
      ? (text(gpus[0].model) ?? 'Graphics')
      : gpus.length > 1
        ? `${gpus.length} graphics adapters`
        : 'Graphics'

  return (
    <Page>
      <Hero
        title={title}
        sub={joinParts(
          gpus.length > 1 ? vendors.join(', ') : text(gpus[0]?.vendor),
          totalVram ? `${vram(totalVram)} video memory` : null
        )}
      />
      <LiveGpu />
      {gpus.length === 0 ? (
        <Empty
          title="No graphics adapters reported"
          desc="The system did not list any GPU or display adapter."
        />
      ) : (
        gpus.map((gpu, i) => (
          <Section
            key={`${gpu.model}-${i}`}
            title={gpus.length > 1 ? `${text(gpu.model) ?? `Adapter ${i + 1}`}` : 'Adapter'}
            aside={
              <>
                {gpu.external ? <Badge tone="info">External</Badge> : null}
                {gpu.vramDynamic ? <Badge>Shared memory</Badge> : null}
              </>
            }
          >
            <Telemetry gpu={gpu} />
            <Panel>
              <Props
                items={[
                  { label: 'Model', value: text(gpu.model) },
                  { label: 'Vendor', value: text(gpu.vendor) },
                  { label: 'Name', value: text(gpu.name) },
                  { label: 'Bus', value: text(gpu.bus) },
                  { label: 'Video memory', value: vram(gpu.vram) },
                  {
                    label: 'Memory type',
                    value:
                      gpu.vramDynamic === undefined
                        ? null
                        : gpu.vramDynamic
                          ? 'Shared with system'
                          : 'Dedicated'
                  },
                  {
                    label: 'GPU cores',
                    value:
                      isNum(Number(gpu.cores)) && Number(gpu.cores) > 0
                        ? plural(Number(gpu.cores), 'core')
                        : null
                  },
                  { label: 'Metal', value: text(gpu.metalVersion) },
                  { label: 'External', value: gpu.external ? yesNo(gpu.external) : null },
                  {
                    label: 'Core clock',
                    value: isNum(gpu.clockCore) ? `${gpu.clockCore} MHz` : null
                  },
                  {
                    label: 'Memory clock',
                    value: isNum(gpu.clockMemory) ? `${gpu.clockMemory} MHz` : null
                  },
                  {
                    label: 'Driver version',
                    value: text(gpu.driverVersion),
                    mono: true,
                    copy: true
                  },
                  { label: 'Vendor ID', value: text(gpu.vendorId), mono: true },
                  { label: 'Device ID', value: text(gpu.deviceId), mono: true, copy: true },
                  { label: 'Subsystem vendor', value: text(gpu.subVendor), mono: true },
                  { label: 'Subsystem device', value: text(gpu.subDeviceId), mono: true },
                  { label: 'PCI bus', value: text(gpu.pciBus), mono: true },
                  { label: 'Bus address', value: text(gpu.busAddress), mono: true },
                  { label: 'PCI ID', value: text(gpu.pciID), mono: true, full: true }
                ]}
              />
            </Panel>
          </Section>
        ))
      )}
    </Page>
  )
}
