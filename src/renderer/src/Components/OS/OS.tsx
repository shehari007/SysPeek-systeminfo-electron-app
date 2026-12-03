import { useEffect, useState } from 'react'
import type { StaticInfo, ToolVersions } from '@shared/ipc'
import { sysapi } from '../../lib/api'
import { Empty, Facts, Hero, Loading, Page, Panel, Props, Section } from '../ui/kit'
import { DataTable, type Column } from '../ui/DataTable'
import { joinParts, plural, text, words, yesNo } from '../../lib/format'

interface Tool {
  name: string
  version: string
}

const TOOL_COLUMNS: Column<Tool>[] = [
  {
    key: 'name',
    title: 'Tool',
    render: (t) => <span className="cell-strong">{t.name}</span>,
    sort: (a, b) => a.name.localeCompare(b.name)
  },
  {
    key: 'version',
    title: 'Version',
    width: '40%',
    render: (t) => <span className="mono">{t.version}</span>
  }
]

/** Installed runtimes and developer tools. Probing them takes a few seconds, so
 *  it runs when this page opens instead of at launch. */
function Tools(): React.JSX.Element {
  const [tools, setTools] = useState<Tool[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    sysapi
      .getVersions()
      .then((v: ToolVersions) => {
        if (!active) return
        setTools(
          Object.entries(v)
            .filter(([, version]) => typeof version === 'string' && version.trim() !== '')
            .map(([name, version]) => ({ name, version: String(version) }))
        )
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <Section
      title="Runtimes and tools"
      desc={tools ? plural(tools.length, 'tool') + ' found' : undefined}
    >
      <Panel>
        {failed ? (
          <Empty title="Tool versions could not be read" />
        ) : tools === null ? (
          <Loading label="Looking for installed tools…" />
        ) : (
          <DataTable
            label="Runtimes and tools"
            rows={tools}
            columns={TOOL_COLUMNS}
            rowKey={(t) => t.name}
            defaultSort={{ key: 'name', dir: 'asc' }}
            empty="No runtimes or developer tools found"
          />
        )}
      </Panel>
    </Section>
  )
}

export default function OS({ info }: { info: StaticInfo }): React.JSX.Element {
  const os = info.osInfo
  const uuid = info.uuid
  const macs = uuid?.macs ?? []

  return (
    <Page>
      <Hero
        title={words(text(os?.distro), text(os?.release)) || 'Operating system'}
        sub={joinParts(
          text(os?.codename),
          os?.kernel ? `kernel ${os.kernel}` : null,
          text(os?.arch)
        )}
      />
      <Facts
        items={[
          { label: 'Architecture', value: text(os?.arch) ?? '—' },
          { label: 'Build', value: text(os?.build) ?? '—' },
          {
            label: 'Boot',
            value: os?.uefi === true ? 'UEFI' : os?.uefi === false ? 'Legacy BIOS' : '—'
          },
          { label: 'Session', value: os?.remoteSession ? 'Remote' : 'Local' }
        ]}
      />
      <Section title="System">
        <Panel>
          <Props
            items={[
              { label: 'Hostname', value: text(os?.hostname), mono: true, copy: true },
              { label: 'Fully qualified name', value: text(os?.fqdn), mono: true, copy: true },
              { label: 'Platform', value: text(os?.platform) },
              { label: 'Distribution', value: text(os?.distro) },
              { label: 'Release', value: text(os?.release) },
              { label: 'Codename', value: text(os?.codename) },
              { label: 'Kernel', value: text(os?.kernel), mono: true },
              { label: 'Build', value: text(os?.build), mono: true },
              { label: 'Service pack', value: text(os?.servicepack) },
              { label: 'Code page', value: text(os?.codepage), mono: true },
              { label: 'UEFI boot', value: yesNo(os?.uefi) },
              { label: 'Hypervisor present', value: yesNo(os?.hypervizor) },
              { label: 'Remote session', value: yesNo(os?.remoteSession) },
              { label: 'Serial', value: text(os?.serial), mono: true, copy: true }
            ]}
          />
        </Panel>
      </Section>
      <Section title="Identifiers">
        <Panel>
          <Props
            cols={1}
            items={[
              { label: 'OS UUID', value: text(uuid?.os), mono: true, copy: true },
              { label: 'Hardware UUID', value: text(uuid?.hardware), mono: true, copy: true },
              ...macs.map((mac, i) => ({
                label: macs.length > 1 ? `MAC address ${i + 1}` : 'MAC address',
                value: text(mac),
                mono: true,
                copy: true
              }))
            ]}
          />
        </Panel>
      </Section>
      <Tools />
    </Page>
  )
}
