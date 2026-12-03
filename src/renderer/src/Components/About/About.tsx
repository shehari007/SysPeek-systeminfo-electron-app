import type { SystemMeta } from '@shared/ipc'
import { platformName } from '../../lib/format'
import { LINKS, openLink } from '../../lib/links'
import { AppIcon, Icon, type IconName } from '../ui/icons'
import { SystroniumLogo } from '../ui/brand'
import { Button } from '../ui/controls'
import { Page, Panel, Props, Section } from '../ui/kit'

const PROJECT_LINKS: { label: string; url: string; icon: IconName }[] = [
  { label: 'Source code', url: LINKS.repo, icon: 'code' },
  { label: 'Release notes', url: `${LINKS.repo}/releases`, icon: 'download' },
  { label: 'Report an issue', url: `${LINKS.repo}/issues`, icon: 'bug' },
  { label: 'Author', url: LINKS.author, icon: 'user' }
]

export default function About({ meta }: { meta: SystemMeta | null }): React.JSX.Element {
  return (
    <Page>
      <header className="about-head">
        <AppIcon size={60} />
        <div>
          <h2 className="hero-title">SysPeek</h2>
          <p className="hero-sub">
            Version {meta?.appVersion ?? '—'} · System information and live hardware monitoring
          </p>
        </div>
      </header>

      <Section title="Credits">
        <Panel>
          <div className="credit">
            <div className="credit-logo">
              <SystroniumLogo height={34} />
            </div>
            <div className="credit-body">
              <div className="credit-title">Powered by Systronium Technologies</div>
              <div className="credit-desc">
                SysPeek is designed, built and maintained by Systronium Technologies.
              </div>
            </div>
            <Button icon="external" size="sm" onClick={() => openLink(LINKS.systronium)}>
              systronium.com
            </Button>
          </div>
          <div className="credit">
            <div className="credit-logo">
              <span className="credit-wordmark mono">systeminformation</span>
            </div>
            <div className="credit-body">
              <div className="credit-title">Hardware data by systeminformation</div>
              <div className="credit-desc">
                Hardware, sensor and operating system details are collected with the open source
                systeminformation library by Sebastian Hildebrandt, released under the MIT License.
              </div>
            </div>
            <Button icon="external" size="sm" onClick={() => openLink(LINKS.systeminformation)}>
              systeminformation.io
            </Button>
          </div>
        </Panel>
      </Section>

      <Section title="Runtime">
        <Panel>
          <Props
            items={[
              { label: 'Version', value: meta?.appVersion, copy: true },
              {
                label: 'Platform',
                value: meta ? `${platformName(meta.platform)} (${meta.arch})` : null
              },
              { label: 'Electron', value: meta?.electronVersion, mono: true },
              { label: 'Chromium', value: meta?.chromeVersion, mono: true },
              { label: 'Node.js', value: meta?.nodeVersion, mono: true },
              { label: 'V8', value: meta?.v8Version, mono: true },
              {
                label: 'Build',
                value: meta ? (meta.isPackaged ? 'Release' : 'Development') : null
              },
              {
                label: 'Privileges',
                value: meta ? (meta.isElevated ? 'Elevated' : 'Standard user') : null
              }
            ]}
          />
        </Panel>
      </Section>

      <Section title="Project">
        <Panel>
          <div className="link-list">
            {PROJECT_LINKS.map((l) => (
              <button
                key={l.url}
                type="button"
                className="link-row"
                onClick={() => openLink(l.url)}
              >
                <Icon name={l.icon} />
                <span>{l.label}</span>
                <span className="link-url">{l.url.replace('https://', '')}</span>
                <Icon name="external" size={13} />
              </button>
            ))}
          </div>
        </Panel>
      </Section>

      <p className="muted" style={{ fontSize: 12 }}>
        © {new Date().getFullYear()} Muhammad Sheharyar Butt. Released under the MIT License.
      </p>
    </Page>
  )
}
