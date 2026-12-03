import type { StaticInfo } from '@shared/ipc'
import { Badge, Empty, Facts, Hero, Page, Panel, Props, Section } from '../ui/kit'
import { formatBytes, text } from '../../lib/format'
import { machineName } from '../../lib/machine'

export default function SystemInfo({ info }: { info: StaticInfo }): React.JSX.Element {
  const system = info.system
  const bios = info.bios
  const board = info.baseboard
  const chassis = info.chassis
  const isVirtual = Boolean(system?.virtual)
  const features = bios?.features ?? []

  const machine = [
    { label: 'Manufacturer', value: text(system?.manufacturer) },
    { label: 'Model', value: text(system?.model) },
    { label: 'Version', value: text(system?.version) },
    { label: 'SKU', value: text(system?.sku), mono: true },
    { label: 'Virtual host', value: text(system?.virtualHost) },
    { label: 'Serial number', value: text(system?.serial), mono: true, copy: true },
    { label: 'UUID', value: text(system?.uuid), mono: true, copy: true, full: true }
  ]

  const motherboard = [
    { label: 'Manufacturer', value: text(board?.manufacturer) },
    { label: 'Model', value: text(board?.model) },
    { label: 'Version', value: text(board?.version) },
    { label: 'Asset tag', value: text(board?.assetTag), mono: true },
    {
      label: 'Memory capacity',
      value: board?.memMax ? formatBytes(board.memMax, 0) : null,
      hint: 'Maximum installable memory reported by the board'
    },
    { label: 'Memory slots', value: board?.memSlots ? String(board.memSlots) : null },
    { label: 'Serial number', value: text(board?.serial), mono: true, copy: true }
  ]

  const firmware = [
    { label: 'Vendor', value: text(bios?.vendor) },
    { label: 'Version', value: text(bios?.version), mono: true },
    { label: 'Release date', value: text(bios?.releaseDate) },
    { label: 'Revision', value: text(bios?.revision), mono: true },
    { label: 'Language', value: text(bios?.language) },
    { label: 'Serial', value: text(bios?.serial), mono: true, copy: true },
    { label: 'Features', value: features.length ? features.join(', ') : null, full: true }
  ]

  const enclosure = [
    { label: 'Type', value: text(chassis?.type) },
    { label: 'Manufacturer', value: text(chassis?.manufacturer) },
    { label: 'Model', value: text(chassis?.model) },
    { label: 'Version', value: text(chassis?.version) },
    { label: 'SKU', value: text(chassis?.sku), mono: true },
    { label: 'Asset tag', value: text(chassis?.assetTag), mono: true },
    { label: 'Serial number', value: text(chassis?.serial), mono: true, copy: true }
  ]

  const sections = [
    { title: 'Machine', items: machine },
    { title: 'Motherboard', items: motherboard },
    { title: 'Firmware', items: firmware },
    { title: 'Enclosure', items: enclosure }
  ].filter((s) => s.items.some((i) => i.value))

  return (
    <Page>
      <Hero
        title={machineName(info)}
        sub={text(system?.manufacturer) ?? undefined}
        aside={
          <Badge tone={isVirtual ? 'info' : 'neutral'}>
            {isVirtual ? 'Virtual machine' : 'Physical machine'}
          </Badge>
        }
      />
      <Facts
        items={[
          { label: 'Model identifier', value: text(system?.model) ?? '—' },
          { label: 'Firmware', value: text(bios?.version) ?? '—' },
          { label: 'Board', value: text(board?.model) ?? '—' },
          { label: 'Enclosure', value: text(chassis?.type) ?? '—' }
        ]}
      />
      {sections.length === 0 ? (
        <Empty
          title="No system identity reported"
          desc="This platform did not expose manufacturer, firmware or board details."
        />
      ) : (
        sections.map((s) => (
          <Section key={s.title} title={s.title}>
            <Panel>
              <Props items={s.items} />
            </Panel>
          </Section>
        ))
      )}
    </Page>
  )
}
