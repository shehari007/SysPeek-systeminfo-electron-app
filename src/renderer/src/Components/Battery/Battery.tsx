import { useEffect, useState } from 'react'
import type { BatteryInfo, StaticInfo } from '@shared/ipc'
import { sysapi } from '../../lib/api'
import { Badge, Empty, Facts, Hero, Meter, Page, Panel, Props, Section, type Prop } from '../ui/kit'
import { formatDuration, joinParts, text, words, yesNo, type Tone } from '../../lib/format'

const REFRESH_MS = 15_000

function capacity(value: number | null | undefined, unit: string): string | null {
  return value ? `${value.toLocaleString()} ${unit}` : null
}

function chargeTone(b: BatteryInfo): Tone | undefined {
  if (b.isCharging || b.acConnected) return undefined
  if (b.percent <= 10) return 'bad'
  if (b.percent <= 20) return 'warn'
  return undefined
}

function batteryProps(b: BatteryInfo): Prop[] {
  const unit = b.capacityUnit || 'mWh'
  return [
    { label: 'Power source', value: b.acConnected ? 'Power adapter' : 'Battery' },
    { label: 'Charging', value: yesNo(b.isCharging) },
    {
      label: 'Time remaining',
      value: b.timeRemaining > 0 ? formatDuration(b.timeRemaining * 60) : null
    },
    { label: 'Voltage', value: b.voltage ? `${b.voltage.toFixed(2)} V` : null },
    { label: 'Current capacity', value: capacity(b.currentCapacity, unit) },
    { label: 'Full charge capacity', value: capacity(b.maxCapacity, unit) },
    { label: 'Design capacity', value: capacity(b.designedCapacity, unit) },
    { label: 'Cycle count', value: b.cycleCount ? b.cycleCount.toLocaleString() : null },
    { label: 'Chemistry', value: text(b.type) },
    { label: 'Manufacturer', value: text(b.manufacturer) },
    { label: 'Model', value: text(b.model) },
    { label: 'Serial number', value: text(b.serial), mono: true, copy: true }
  ]
}

export default function Battery({ info }: { info: StaticInfo }): React.JSX.Element {
  const [battery, setBattery] = useState<BatteryInfo | undefined>(info.battery)

  // Charge and power source move while the app is open, so keep them current.
  useEffect(() => {
    let active = true
    const load = (): void => {
      sysapi
        .getBattery()
        .then((b) => {
          if (active) setBattery(b)
        })
        .catch(() => {})
    }
    load()
    const id = window.setInterval(load, REFRESH_MS)
    return () => {
      active = false
      window.clearInterval(id)
    }
  }, [])

  if (!battery?.hasBattery) {
    return (
      <Page>
        <Hero title="Battery" sub="No battery detected" />
        <Empty
          title="This computer runs on external power"
          desc="No internal or removable battery was reported."
        />
      </Page>
    )
  }

  const b = battery
  const unit = b.capacityUnit || 'mWh'
  const health =
    b.designedCapacity > 0 && b.maxCapacity > 0 ? (b.maxCapacity / b.designedCapacity) * 100 : null
  const state = b.isCharging ? 'Charging' : b.acConnected ? 'Plugged in' : 'On battery'
  const remaining = b.timeRemaining > 0 ? `${formatDuration(b.timeRemaining * 60)} remaining` : null
  const extra = b.additionalBatteries ?? []

  return (
    <Page>
      <Hero
        title={`${b.percent}% charged`}
        sub={joinParts(state, remaining, words(text(b.manufacturer), text(b.model)))}
        aside={<Badge tone={b.isCharging ? 'good' : (chargeTone(b) ?? 'neutral')}>{state}</Badge>}
      />
      <Facts
        items={[
          { label: 'Charge', value: `${b.percent}%` },
          {
            label: 'Health',
            value: health !== null ? `${Math.min(100, health).toFixed(0)}%` : '—'
          },
          { label: 'Cycle count', value: b.cycleCount ? b.cycleCount.toLocaleString() : '—' },
          {
            label: 'Time remaining',
            value: b.timeRemaining > 0 ? formatDuration(b.timeRemaining * 60) : '—'
          }
        ]}
      />
      <Section title="Capacity">
        <Panel pad>
          <div className="stack">
            <Meter
              label="Charge"
              value={`${b.percent}%`}
              percent={b.percent}
              tone={chargeTone(b)}
            />
            {health !== null ? (
              <Meter
                label="Health (full charge vs design capacity)"
                value={`${b.maxCapacity.toLocaleString()} of ${b.designedCapacity.toLocaleString()} ${unit}`}
                percent={health}
                tone={health < 60 ? 'bad' : health < 80 ? 'warn' : undefined}
              />
            ) : null}
          </div>
        </Panel>
      </Section>
      <Section title="Details">
        <Panel>
          <Props items={batteryProps(b)} />
        </Panel>
      </Section>
      {extra.map((x, i) => (
        <Section key={`${x.serial || x.model}-${i}`} title={`Battery ${i + 2}`}>
          <Panel>
            <Props
              items={[
                { label: 'Charge', value: `${x.percent}%` },
                ...batteryProps(x as BatteryInfo)
              ]}
            />
          </Panel>
        </Section>
      ))}
    </Page>
  )
}
