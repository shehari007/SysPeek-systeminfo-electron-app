import { useMemo } from 'react'
import type { StaticInfo } from '@shared/ipc'
import { Badge, Facts, Grid, Hero, Metric, Page, Panel, Props, Section } from '../ui/kit'
import { formatBytes, formatGHz, joinParts, plural, text, yesNo } from '../../lib/format'
import { cpuName } from '../../lib/machine'
import { useLiveHistory, useLiveStats } from '../../lib/live'
import TimeSeries from '../Charts/TimeSeries'
import CoreBars from '../Charts/CoreBars'
import Sensors from '../Charts/Sensors'

/** Names for the instruction-set extensions people look for. */
const FLAG_LABELS: Record<string, string> = {
  avx: 'AVX',
  avx2: 'AVX2',
  avx512f: 'AVX-512',
  avx512: 'AVX-512',
  sse: 'SSE',
  sse2: 'SSE2',
  sse3: 'SSE3',
  ssse3: 'SSSE3',
  sse4_1: 'SSE4.1',
  sse4_2: 'SSE4.2',
  sse4a: 'SSE4a',
  aes: 'AES-NI',
  sha_ni: 'SHA',
  sha: 'SHA',
  fma: 'FMA3',
  fma4: 'FMA4',
  bmi1: 'BMI1',
  bmi2: 'BMI2',
  f16c: 'F16C',
  vmx: 'VT-x',
  svm: 'AMD-V',
  smx: 'TXT',
  ht: 'Hyper-Threading',
  nx: 'NX',
  rdrand: 'RDRAND',
  rdseed: 'RDSEED',
  popcnt: 'POPCNT',
  pclmulqdq: 'PCLMULQDQ',
  pdpe1gb: '1 GB pages',
  lm: 'x86-64'
}

const pct = (v: number): string => `${v.toFixed(1)}%`

function LiveActivity({ platform }: { platform: string | undefined }): React.JSX.Element {
  const live = useLiveStats()
  const h = useLiveHistory()
  const power = live?.sensors.cpuPower ?? null

  return (
    <Section title="Activity">
      <Grid cols={4}>
        <Panel>
          <Metric label="Load" value={live ? live.cpuLoad.toFixed(1) : '—'} unit="%" padded />
        </Panel>
        <Panel>
          <Metric
            label="Clock"
            value={live?.cpuSpeed ? live.cpuSpeed.toFixed(2) : '—'}
            unit="GHz"
            padded
          />
        </Panel>
        <Panel>
          <Metric
            label="Temperature"
            value={live?.cpuTemp != null ? Math.round(live.cpuTemp) : '—'}
            unit={live?.cpuTemp != null ? '°C' : undefined}
            sub={live?.cpuTemp == null ? 'No sensor reading' : undefined}
            padded
          />
        </Panel>
        <Panel>
          {power != null ? (
            <Metric label="Package power" value={power.toFixed(1)} unit="W" padded />
          ) : (
            <Metric
              label="Logical cores"
              value={live ? live.cpuCores.length : '—'}
              sub="reporting load"
              padded
            />
          )}
        </Panel>
      </Grid>
      <Panel title="Load history" pad>
        <TimeSeries
          label="CPU load history"
          t={h.t}
          series={[{ label: 'Load', values: h.cpu, color: 'series-1' }]}
          yMax={100}
          height={180}
          format={pct}
          axisFormat={(v) => `${v.toFixed(0)}%`}
        />
      </Panel>
      <Panel title="Per core" sub="Load on each logical processor" pad>
        <CoreBars cores={live?.cpuCores ?? []} />
      </Panel>
      <Sensors sensors={live?.sensors} platform={platform} />
    </Section>
  )
}

export default function CPU({ info }: { info: StaticInfo }): React.JSX.Element {
  const cpu = info.cpu
  const cache = info.cpuCache

  const flags = useMemo(() => {
    const parts = (cpu?.flags ?? '').trim().split(/\s+/).filter(Boolean)
    const known: string[] = []
    const seen = new Set<string>()
    for (const p of parts) {
      const label = FLAG_LABELS[p.toLowerCase()]
      if (label && !seen.has(label)) {
        seen.add(label)
        known.push(label)
      }
    }
    const other = parts.filter((p) => !FLAG_LABELS[p.toLowerCase()])
    return { known, other, total: parts.length }
  }, [cpu?.flags])

  const hybrid = Boolean(cpu?.performanceCores || cpu?.efficiencyCores)
  const maxClock = Math.max(cpu?.speed ?? 0, cpu?.speedMax ?? 0)
  const threadsPerCore =
    cpu?.physicalCores && cpu.cores ? Math.round(cpu.cores / cpu.physicalCores) : null
  const cacheTotal = (cache?.l1d ?? 0) + (cache?.l1i ?? 0) + (cache?.l2 ?? 0) + (cache?.l3 ?? 0)

  const coresFact = hybrid
    ? `${cpu?.performanceCores ?? 0}P + ${cpu?.efficiencyCores ?? 0}E`
    : String(cpu?.physicalCores ?? '—')

  return (
    <Page>
      <Hero
        title={cpuName(info) || 'Processor'}
        sub={joinParts(
          text(cpu?.vendor),
          cpu?.physicalCores ? plural(cpu.physicalCores, 'core') : null,
          cpu?.cores ? plural(cpu.cores, 'thread') : null,
          text(cpu?.socket)
        )}
        aside={
          cpu?.virtualization !== undefined ? (
            <Badge tone={cpu.virtualization ? 'good' : 'neutral'}>
              Virtualization {cpu.virtualization ? 'enabled' : 'disabled'}
            </Badge>
          ) : null
        }
      />
      <Facts
        items={[
          { label: 'Cores', value: coresFact },
          { label: 'Threads', value: String(cpu?.cores ?? '—') },
          { label: 'Base clock', value: formatGHz(cpu?.speed) },
          { label: 'Max clock', value: formatGHz(maxClock) },
          { label: 'Cache', value: cacheTotal ? formatBytes(cacheTotal) : '—' }
        ]}
      />

      <LiveActivity platform={info.osInfo?.platform} />

      <Section title="Specification">
        <Panel>
          <Props
            items={[
              { label: 'Manufacturer', value: text(cpu?.manufacturer) },
              { label: 'Brand', value: text(cpu?.brand), copy: true },
              { label: 'Vendor', value: text(cpu?.vendor) },
              { label: 'Socket', value: text(cpu?.socket) },
              { label: 'Family', value: text(cpu?.family), mono: true },
              { label: 'Model', value: text(cpu?.model), mono: true },
              { label: 'Stepping', value: text(cpu?.stepping), mono: true },
              { label: 'Revision', value: text(cpu?.revision), mono: true },
              { label: 'Minimum clock', value: cpu?.speedMin ? formatGHz(cpu.speedMin) : null },
              { label: 'Maximum clock', value: maxClock ? formatGHz(maxClock) : null },
              { label: 'Governor', value: text(cpu?.governor) },
              { label: 'Voltage', value: cpu?.voltage ? `${cpu.voltage} V` : null },
              { label: 'Virtualization', value: yesNo(cpu?.virtualization) }
            ]}
          />
        </Panel>
      </Section>

      <Grid cols={2}>
        <Section title="Topology">
          <Panel>
            <Props
              cols={1}
              items={[
                { label: 'Packages', value: text(cpu?.processors) },
                { label: 'Physical cores', value: text(cpu?.physicalCores) },
                { label: 'Logical processors', value: text(cpu?.cores) },
                { label: 'Performance cores', value: hybrid ? text(cpu?.performanceCores) : null },
                { label: 'Efficiency cores', value: hybrid ? text(cpu?.efficiencyCores) : null },
                {
                  label: 'Threads per core',
                  value: threadsPerCore ? String(threadsPerCore) : null
                }
              ]}
            />
          </Panel>
        </Section>
        <Section title="Cache">
          <Panel>
            <Props
              cols={1}
              items={[
                { label: 'L1 data', value: cache?.l1d ? formatBytes(cache.l1d) : null, keep: true },
                {
                  label: 'L1 instruction',
                  value: cache?.l1i ? formatBytes(cache.l1i) : null,
                  keep: true
                },
                { label: 'L2', value: cache?.l2 ? formatBytes(cache.l2) : null, keep: true },
                { label: 'L3', value: cache?.l3 ? formatBytes(cache.l3) : null, keep: true }
              ]}
            />
          </Panel>
        </Section>
      </Grid>

      {flags.total > 0 ? (
        <Section title="Instruction set" desc={plural(flags.total, 'flag')}>
          <Panel pad>
            <div className="flags">
              {flags.known.map((f) => (
                <span className="flag" data-known="true" key={f}>
                  {f}
                </span>
              ))}
              {flags.other.map((f) => (
                <span className="flag" key={f}>
                  {f}
                </span>
              ))}
            </div>
          </Panel>
        </Section>
      ) : null}
    </Page>
  )
}
