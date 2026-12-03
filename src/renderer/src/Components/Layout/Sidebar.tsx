import { memo } from 'react'
import { BrandMark, Icon } from '../ui/icons'
import { NAV, FOOTER_NAV, type NavItem, type PageKey } from '../../nav'
import { memoryPercent, useLiveStats } from '../../lib/live'
import { loadTone } from '../../lib/format'
import { MiniBar } from '../ui/kit'

interface SidebarProps {
  current: PageKey
  host: string | undefined
  onNavigate: (key: PageKey) => void
}

function NavButton({
  item,
  current,
  onNavigate
}: {
  item: NavItem
  current: PageKey
  onNavigate: (key: PageKey) => void
}): React.JSX.Element {
  return (
    <button
      type="button"
      className="nav-item"
      aria-current={item.key === current ? 'page' : undefined}
      title={item.label}
      onClick={() => onNavigate(item.key)}
    >
      <Icon name={item.icon} />
      <span className="nav-label">{item.label}</span>
    </button>
  )
}

/** Only this block subscribes to live stats, so the nav itself never re-renders on a tick. */
function Vitals(): React.JSX.Element {
  const live = useLiveStats()
  const cpu = live?.cpuLoad ?? 0
  const mem = memoryPercent(live)
  return (
    <div className="vitals" aria-label="Live usage">
      <div>
        <div className="vital-head">
          <span>CPU</span>
          <b>{live ? `${cpu.toFixed(0)}%` : '—'}</b>
        </div>
        <MiniBar percent={cpu} tone={loadTone(cpu)} />
      </div>
      <div>
        <div className="vital-head">
          <span>Memory</span>
          <b>{live ? `${mem.toFixed(0)}%` : '—'}</b>
        </div>
        <MiniBar percent={mem} tone={loadTone(mem, 85, 95)} />
      </div>
    </div>
  )
}

function Sidebar({ current, host, onNavigate }: SidebarProps): React.JSX.Element {
  return (
    <aside className="sidebar">
      <div className="sidebar-head">
        <BrandMark />
        <div className="brand-text">
          <span className="brand-name">SysPeek</span>
          {host ? <span className="brand-host truncate">{host}</span> : null}
        </div>
      </div>
      <nav className="nav" aria-label="Sections">
        {NAV.map((group) => (
          <div className="nav-group" key={group.label}>
            <div className="nav-group-label">{group.label}</div>
            {group.items.map((item) => (
              <NavButton key={item.key} item={item} current={current} onNavigate={onNavigate} />
            ))}
          </div>
        ))}
      </nav>
      <div className="sidebar-foot">
        <Vitals />
        {FOOTER_NAV.map((item) => (
          <NavButton key={item.key} item={item} current={current} onNavigate={onNavigate} />
        ))}
      </div>
    </aside>
  )
}

export default memo(Sidebar)
