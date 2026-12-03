import { useState, type ReactNode } from 'react'
import type { AppSettings, SystemMeta, ThresholdSettings } from '@shared/ipc'
import { sysapi } from '../../lib/api'
import { checkForUpdates, exportReport } from '../../lib/actions'
import { toast } from '../../lib/toast'
import { Badge, Hero, Loading, Page, Panel, Section } from '../ui/kit'
import { Button, RangeField, Segmented, Select, Switch } from '../ui/controls'

const ACCENTS = [
  { name: 'Blue', value: '#3b82f6' },
  { name: 'Indigo', value: '#6366f1' },
  { name: 'Teal', value: '#14b8a6' },
  { name: 'Green', value: '#22c55e' },
  { name: 'Amber', value: '#f59e0b' },
  { name: 'Rose', value: '#f43f5e' },
  { name: 'Graphite', value: '#a1a1aa' }
]

function Setting({
  label,
  hint,
  children
}: {
  label: string
  hint?: string
  children: ReactNode
}): React.JSX.Element {
  return (
    <div className="setting">
      <div className="setting-text">
        <div className="setting-label">{label}</div>
        {hint ? <div className="setting-hint">{hint}</div> : null}
      </div>
      {children}
    </div>
  )
}

/** A slider that previews while dragging and saves once, on release. */
function Threshold({
  label,
  hint,
  field,
  suffix,
  thresholds,
  onChange
}: {
  label: string
  hint: string
  field: keyof ThresholdSettings
  suffix: string
  thresholds: ThresholdSettings
  onChange: (patch: Partial<AppSettings>) => void
}): React.JSX.Element {
  const saved = thresholds[field]
  // The draft only applies to the saved value it started from, so once the new
  // value is stored (or changes elsewhere) the slider follows the store again.
  const [draft, setDraft] = useState<{ value: number; base: number } | null>(null)
  const value = draft && draft.base === saved ? draft.value : saved

  return (
    <Setting label={label} hint={hint}>
      <RangeField
        label={label}
        min={50}
        max={100}
        value={value}
        suffix={suffix}
        onChange={(v) => setDraft({ value: v, base: saved })}
        onCommit={(v) => onChange({ thresholds: { ...thresholds, [field]: v } })}
      />
    </Setting>
  )
}

interface SettingsProps {
  settings: AppSettings | null
  meta: SystemMeta | null
  onChange: (patch: Partial<AppSettings>) => void
}

export default function Settings({
  settings: s,
  meta,
  onChange
}: SettingsProps): React.JSX.Element {
  if (!s) return <Loading />

  const relaunchAdmin = async (): Promise<void> => {
    const ok = await sysapi.relaunchAsAdmin()
    if (!ok) toast({ tone: 'bad', title: 'Could not relaunch as administrator' })
  }

  return (
    <Page>
      <Hero title="Settings" sub="Changes apply immediately and are kept between launches." />

      <Section title="Appearance">
        <Panel>
          <Setting label="Theme">
            <Segmented
              label="Theme"
              value={s.theme}
              onChange={(theme) => onChange({ theme })}
              options={[
                { label: 'Dark', value: 'dark' },
                { label: 'Light', value: 'light' }
              ]}
            />
          </Setting>
          <Setting label="Accent color" hint="Used for selection, focus and primary actions.">
            <div className="swatches" role="radiogroup" aria-label="Accent color">
              {ACCENTS.map((a) => (
                <button
                  key={a.value}
                  type="button"
                  role="radio"
                  className="swatch"
                  aria-checked={s.accentColor.toLowerCase() === a.value}
                  aria-label={a.name}
                  title={a.name}
                  style={{ ['--c' as string]: a.value }}
                  onClick={() => onChange({ accentColor: a.value })}
                />
              ))}
            </div>
          </Setting>
        </Panel>
      </Section>

      <Section title="Monitoring">
        <Panel>
          <Setting
            label="Refresh interval"
            hint="How often live telemetry is sampled. Longer intervals use less power."
          >
            <Select
              label="Refresh interval"
              value={s.refreshMs}
              onChange={(refreshMs) => onChange({ refreshMs })}
              options={[
                { label: 'Every second', value: 1000 },
                { label: 'Every 2 seconds', value: 2000 },
                { label: 'Every 5 seconds', value: 5000 },
                { label: 'Every 10 seconds', value: 10000 }
              ]}
            />
          </Setting>
          <Setting
            label="Show system volumes"
            hint="Include OS snapshots and firmware partitions in volume lists."
          >
            <Switch
              label="Show system volumes"
              checked={s.showSystemDrives}
              onChange={(showSystemDrives) => onChange({ showSystemDrives })}
            />
          </Setting>
        </Panel>
      </Section>

      <Section title="Window">
        <Panel>
          <Setting label="Open at launch" hint="How the window appears when SysPeek starts.">
            <Select
              label="Open at launch"
              value={s.startMode}
              onChange={(startMode) => onChange({ startMode })}
              options={[
                { label: 'Maximized', value: 'maximized' },
                { label: 'Full screen', value: 'fullscreen' },
                { label: 'Last size and position', value: 'remember' }
              ]}
            />
          </Setting>
          <Setting
            label="Minimize to tray"
            hint="Hide the window instead of minimizing it to the taskbar."
          >
            <Switch
              label="Minimize to tray"
              checked={s.minimizeToTray}
              onChange={(minimizeToTray) => onChange({ minimizeToTray })}
            />
          </Setting>
          <Setting
            label="Keep running when closed"
            hint="Closing the window leaves SysPeek in the tray."
          >
            <Switch
              label="Keep running when closed"
              checked={s.closeToTray}
              onChange={(closeToTray) => onChange({ closeToTray })}
            />
          </Setting>
          <Setting label="Launch at login">
            <Switch
              label="Launch at login"
              checked={s.launchAtStartup}
              onChange={(launchAtStartup) => onChange({ launchAtStartup })}
            />
          </Setting>
        </Panel>
      </Section>

      <Section title="Alerts">
        <Panel>
          <Setting
            label="Desktop notifications"
            hint="Notify when a reading crosses a threshold below, at most once a minute per alert."
          >
            <Switch
              label="Desktop notifications"
              checked={s.notificationsEnabled}
              onChange={(notificationsEnabled) => onChange({ notificationsEnabled })}
            />
          </Setting>
          <Threshold
            label="CPU temperature"
            hint="Package or core temperature, where a sensor reports it."
            field="cpuTemp"
            suffix=" °C"
            thresholds={s.thresholds}
            onChange={onChange}
          />
          <Threshold
            label="CPU load"
            hint="Average across all cores."
            field="cpuLoad"
            suffix="%"
            thresholds={s.thresholds}
            onChange={onChange}
          />
          <Threshold
            label="Memory use"
            hint="Share of physical memory in use."
            field="memUsage"
            suffix="%"
            thresholds={s.thresholds}
            onChange={onChange}
          />
          <Threshold
            label="Volume use"
            hint="Applies to every mounted volume."
            field="diskUsage"
            suffix="%"
            thresholds={s.thresholds}
            onChange={onChange}
          />
        </Panel>
      </Section>

      <Section title="Maintenance">
        <Panel>
          <Setting
            label="Export report"
            hint="Save the full inventory and a live snapshot as JSON."
          >
            <Button icon="export" onClick={() => void exportReport()}>
              Export…
            </Button>
          </Setting>
          <Setting
            label="Updates"
            hint={meta ? `You are running SysPeek ${meta.appVersion}.` : undefined}
          >
            <Button icon="download" onClick={checkForUpdates}>
              Check now
            </Button>
          </Setting>
          {meta?.platform === 'win32' ? (
            <Setting
              label="Administrator access"
              hint="Some sensors, SMART data and process details are only readable with elevation."
            >
              {meta.isElevated ? (
                <Badge tone="good">Running as administrator</Badge>
              ) : (
                <Button icon="shield" onClick={() => void relaunchAdmin()}>
                  Relaunch as administrator
                </Button>
              )}
            </Setting>
          ) : null}
        </Panel>
      </Section>
    </Page>
  )
}
