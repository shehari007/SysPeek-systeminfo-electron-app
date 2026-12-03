import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Icon, type IconName } from './icons'
import { NONE, type Tone } from '../../lib/format'

/* -------------------------------------------------------------------------- */
/* Page scaffolding                                                            */
/* -------------------------------------------------------------------------- */

export function Page({ children }: { children: ReactNode }): React.JSX.Element {
  return <div className="page">{children}</div>
}

interface HeroProps {
  title: ReactNode
  sub?: ReactNode
  aside?: ReactNode
}

/** The identity line at the top of a page: what this thing is. */
export function Hero({ title, sub, aside }: HeroProps): React.JSX.Element {
  return (
    <header className="hero">
      <div className="hero-text">
        <h2 className="hero-title">{title}</h2>
        {sub ? <p className="hero-sub">{sub}</p> : null}
      </div>
      {aside ? <div className="hero-aside">{aside}</div> : null}
    </header>
  )
}

export interface Fact {
  label: string
  value: ReactNode
}

/** A single hairline-divided strip of headline facts. */
export function Facts({ items }: { items: Fact[] }): React.JSX.Element {
  return (
    <div className="facts">
      <dl className="facts-row">
        {items.map((f) => (
          <div className="fact" key={f.label}>
            <dt className="fact-label">{f.label}</dt>
            <dd
              className="fact-value truncate"
              title={typeof f.value === 'string' ? f.value : undefined}
            >
              {f.value ?? NONE}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

interface SectionProps {
  title: string
  desc?: ReactNode
  aside?: ReactNode
  children: ReactNode
}

export function Section({ title, desc, aside, children }: SectionProps): React.JSX.Element {
  return (
    <section className="section" aria-label={title}>
      <div className="section-head">
        <h3 className="section-title">{title}</h3>
        {desc ? <span className="section-desc">{desc}</span> : null}
        {aside ? <div className="section-aside">{aside}</div> : null}
      </div>
      {children}
    </section>
  )
}

interface PanelProps {
  title?: ReactNode
  sub?: ReactNode
  aside?: ReactNode
  /** Pad the body. Off for edge-to-edge content such as tables and lists. */
  pad?: boolean
  className?: string
  style?: CSSProperties
  children: ReactNode
}

export function Panel({
  title,
  sub,
  aside,
  pad = false,
  className,
  style,
  children
}: PanelProps): React.JSX.Element {
  return (
    <div className={`panel panel-clip ${className ?? ''}`} style={style}>
      {title || aside ? (
        <div className="panel-head">
          {title ? <div className="panel-title truncate">{title}</div> : null}
          {sub ? <div className="panel-sub truncate">{sub}</div> : null}
          {aside ? <div className="panel-aside">{aside}</div> : null}
        </div>
      ) : null}
      {pad ? <div className="panel-body">{children}</div> : children}
    </div>
  )
}

export function Grid({
  cols,
  children
}: {
  cols: 2 | 3 | 4 | 'wide-left'
  children: ReactNode
}): React.JSX.Element {
  return <div className={`grid grid-${cols}`}>{children}</div>
}

/* -------------------------------------------------------------------------- */
/* Property list                                                               */
/* -------------------------------------------------------------------------- */

export interface Prop {
  label: string
  value: ReactNode
  mono?: boolean
  /** Offer a copy button for identifiers. */
  copy?: boolean
  hint?: string
  /** Span every column (long values such as UUIDs and paths). */
  full?: boolean
  /** Show the row even when the value is missing. */
  keep?: boolean
}

function isEmpty(value: ReactNode): boolean {
  return value === null || value === undefined || value === '' || value === false
}

export function CopyButton({ text }: { text: string }): React.JSX.Element {
  const [copied, setCopied] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const copy = (): void => {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopied(true)
        window.clearTimeout(timer.current)
        timer.current = window.setTimeout(() => setCopied(false), 1200)
      })
      .catch(() => {})
  }

  return (
    <button
      type="button"
      className="copy-btn"
      data-copied={copied}
      onClick={copy}
      aria-label={copied ? 'Copied' : 'Copy value'}
      title={copied ? 'Copied' : 'Copy'}
    >
      <Icon name={copied ? 'check' : 'copy'} size={13} />
    </button>
  )
}

interface PropsListProps {
  items: Prop[]
  cols?: 1 | 2 | 3
}

/**
 * The label/value workhorse. Rows without a value are left out unless marked
 * `keep`, so a page lists what the system reported rather than a wall of
 * placeholders.
 */
export function Props({ items, cols = 2 }: PropsListProps): React.JSX.Element | null {
  const visible = items.filter((i) => i.keep || !isEmpty(i.value))
  if (visible.length === 0) return null
  const effectiveCols = Math.min(cols, visible.length)
  return (
    <div className="props">
      <dl className="props-grid" style={{ ['--cols' as string]: effectiveCols }}>
        {visible.map((item) => {
          const empty = isEmpty(item.value)
          return (
            <div className="prop" key={item.label} data-span={item.full ? 'full' : undefined}>
              <dt>
                {item.label}
                {item.hint ? (
                  <span className="prop-hint" title={item.hint}>
                    {' '}
                    <Icon name="info" size={12} label={item.hint} />
                  </span>
                ) : null}
              </dt>
              <dd className={item.mono ? 'mono' : undefined} data-empty={empty}>
                <span>{empty ? NONE : item.value}</span>
                {item.copy && !empty && typeof item.value !== 'object' ? (
                  <CopyButton text={String(item.value)} />
                ) : null}
              </dd>
            </div>
          )
        })}
      </dl>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Metrics, meters and composition                                             */
/* -------------------------------------------------------------------------- */

interface MetricProps {
  label: ReactNode
  value: ReactNode
  unit?: ReactNode
  sub?: ReactNode
  aside?: ReactNode
  /** Chart or key rows rendered under the figure. */
  children?: ReactNode
  /** Pad the bottom (when no edge-to-edge chart follows). */
  padded?: boolean
}

export function Metric({
  label,
  value,
  unit,
  sub,
  aside,
  children,
  padded
}: MetricProps): React.JSX.Element {
  return (
    <div className={`metric ${padded ? 'metric-pad' : ''}`}>
      <div className="metric-head">
        <span className="truncate">{label}</span>
        {aside}
      </div>
      <div className="metric-value">
        {value}
        {unit ? <span className="metric-unit">{unit}</span> : null}
      </div>
      {sub !== undefined ? <div className="metric-sub truncate">{sub}</div> : null}
      {children}
    </div>
  )
}

interface MeterProps {
  label: ReactNode
  value: ReactNode
  percent: number
  tone?: Tone
  small?: boolean
}

export function Meter({ label, value, percent, tone, small }: MeterProps): React.JSX.Element {
  const p = Number.isFinite(percent) ? Math.max(0, Math.min(100, percent)) : 0
  return (
    <div className={small ? 'meter meter-sm' : 'meter'}>
      <div className="meter-head">
        <span className="meter-label truncate">{label}</span>
        <span className="meter-value">{value}</span>
      </div>
      <div
        className="meter-track"
        role="meter"
        aria-label={typeof label === 'string' ? label : undefined}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(p)}
      >
        <div className="meter-fill" data-tone={tone} style={{ width: `${p}%` }} />
      </div>
    </div>
  )
}

/** A bare track for table cells. */
export function MiniBar({ percent, tone }: { percent: number; tone?: Tone }): React.JSX.Element {
  const p = Number.isFinite(percent) ? Math.max(0, Math.min(100, percent)) : 0
  return (
    <div className="meter-track" aria-hidden="true">
      <div className="meter-fill" data-tone={tone} style={{ width: `${p}%` }} />
    </div>
  )
}

export interface Segment {
  label: string
  value: number
  color: string
  display: string
}

/** One whole split into parts, with a legend listing each part's size and share. */
export function SegBar({ parts, total }: { parts: Segment[]; total: number }): React.JSX.Element {
  const safeTotal = total > 0 ? total : 1
  return (
    <div>
      <div
        className="segbar"
        role="img"
        aria-label={parts.map((p) => `${p.label} ${p.display}`).join(', ')}
      >
        {parts.map((p) =>
          p.value > 0 ? (
            <div
              key={p.label}
              className="seg"
              title={`${p.label}: ${p.display}`}
              style={{ flex: `0 0 ${(p.value / safeTotal) * 100}%`, ['--c' as string]: p.color }}
            />
          ) : null
        )}
      </div>
      <div className="seg-legend">
        {parts.map((p) => (
          <div className="seg-key" key={p.label}>
            <span className="key-box" style={{ ['--c' as string]: p.color }} />
            <span>{p.label}</span>
            <b>{p.display}</b>
            <span className="pct">{((p.value / safeTotal) * 100).toFixed(0)}%</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function KeyRow({
  color,
  label,
  value,
  box
}: {
  color: string
  label: ReactNode
  value: ReactNode
  box?: boolean
}): React.JSX.Element {
  return (
    <div className="key">
      <span className={box ? 'key-box' : 'key-line'} style={{ ['--c' as string]: color }} />
      <span className="truncate">{label}</span>
      <b>{value}</b>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Status and feedback                                                         */
/* -------------------------------------------------------------------------- */

export function Badge({
  tone = 'neutral',
  children,
  title
}: {
  tone?: Tone
  children: ReactNode
  title?: string
}): React.JSX.Element {
  return (
    <span className="badge" data-tone={tone} title={title}>
      <span className="badge-dot" aria-hidden="true" />
      {children}
    </span>
  )
}

export function Notice({
  icon = 'info',
  children
}: {
  icon?: IconName
  children: ReactNode
}): React.JSX.Element {
  return (
    <div className="notice" role="note">
      <Icon name={icon} size={15} />
      <div className="notice-body">{children}</div>
    </div>
  )
}

export function Empty({ title, desc }: { title: string; desc?: string }): React.JSX.Element {
  return (
    <div className="empty" role="note">
      <div className="empty-title">{title}</div>
      {desc ? <div className="empty-desc">{desc}</div> : null}
    </div>
  )
}

export function Loading({ label = 'Loading…' }: { label?: string }): React.JSX.Element {
  return (
    <div className="loading" role="status">
      <span className="spinner" aria-hidden="true" />
      {label}
    </div>
  )
}
