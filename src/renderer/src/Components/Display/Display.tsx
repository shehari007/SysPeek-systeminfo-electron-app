import type { StaticInfo } from '@shared/ipc'
import type { Systeminformation } from 'systeminformation'
import { Badge, Empty, Facts, Hero, Page, Panel, Props, Section } from '../ui/kit'
import { joinParts, plural, text, yesNo } from '../../lib/format'

type Screen = Systeminformation.GraphicsDisplayData

// systeminformation reports the physical size in centimeters.
const CM_PER_INCH = 2.54

function res(x: number | null | undefined, y: number | null | undefined): string | null {
  return x && y ? `${x} × ${y}` : null
}

function aspect(x: number | null, y: number | null): string | null {
  if (!x || !y) return null
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))
  const g = gcd(x, y)
  const w = x / g
  const h = y / g
  // Panels such as 3420x2224 reduce to unreadable ratios; show the decimal instead.
  return w > 64 ? `${(x / y).toFixed(2)}:1` : `${w}:${h}`
}

function diagonal(d: Screen): string | null {
  if (!d.sizeX || !d.sizeY) return null
  return `${(Math.hypot(d.sizeX, d.sizeY) / CM_PER_INCH).toFixed(1)}″`
}

function density(d: Screen): string | null {
  if (!d.resolutionX || !d.resolutionY || !d.sizeX || !d.sizeY) return null
  const inches = Math.hypot(d.sizeX, d.sizeY) / CM_PER_INCH
  return inches ? `${Math.round(Math.hypot(d.resolutionX, d.resolutionY) / inches)} ppi` : null
}

function scale(d: Screen): string | null {
  if (!d.resolutionX || !d.currentResX) return null
  const factor = d.resolutionX / d.currentResX
  if (Math.abs(factor - 1) < 0.01) return 'Native (1×)'
  return `${factor.toFixed(factor % 1 === 0 ? 0 : 2)}× (HiDPI)`
}

const width = (d: Screen): number => d.currentResX || d.resolutionX || 0
const height = (d: Screen): number => d.currentResY || d.resolutionY || 0

/** The virtual desktop drawn to scale, like the system display settings. */
function Arrangement({ displays }: { displays: Screen[] }): React.JSX.Element | null {
  const placed = displays.filter((d) => width(d) && height(d))
  if (placed.length === 0) return null
  const minX = Math.min(...placed.map((d) => d.positionX ?? 0))
  const minY = Math.min(...placed.map((d) => d.positionY ?? 0))
  const maxX = Math.max(...placed.map((d) => (d.positionX ?? 0) + width(d)))
  const maxY = Math.max(...placed.map((d) => (d.positionY ?? 0) + height(d)))
  const VIEW_W = 800
  const VIEW_H = 220
  const PAD = 16
  const k = Math.min((VIEW_W - PAD * 2) / (maxX - minX), (VIEW_H - PAD * 2) / (maxY - minY))
  const offsetX = (VIEW_W - (maxX - minX) * k) / 2
  const offsetY = (VIEW_H - (maxY - minY) * k) / 2

  return (
    <svg
      className="arrangement"
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      role="img"
      aria-label={`Desktop arrangement of ${plural(placed.length, 'display')}`}
    >
      {placed.map((d, i) => {
        const x = offsetX + ((d.positionX ?? 0) - minX) * k
        const y = offsetY + ((d.positionY ?? 0) - minY) * k
        const w = width(d) * k
        const h = height(d) * k
        return (
          <g key={i}>
            <rect x={x + 2} y={y + 2} width={w - 4} height={h - 4} rx={6} data-main={d.main} />
            <text x={x + w / 2} y={y + h / 2 - 2} textAnchor="middle">
              {text(d.model) ?? `Display ${i + 1}`}
            </text>
            <text className="sub" x={x + w / 2} y={y + h / 2 + 15} textAnchor="middle">
              {res(width(d), height(d))}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

export default function Display({ info }: { info: StaticInfo }): React.JSX.Element {
  const displays = info.graphics?.displays ?? []
  const primary = displays.find((d) => d.main) ?? displays[0]
  const maxRefresh = displays.reduce((m, d) => Math.max(m, d.currentRefreshRate ?? 0), 0)
  const builtIn = displays.filter((d) => d.builtin).length

  return (
    <Page>
      <Hero
        title={
          displays.length === 1
            ? (text(primary?.model) ?? 'Display')
            : displays.length > 1
              ? plural(displays.length, 'display')
              : 'Displays'
        }
        sub={joinParts(
          primary ? res(primary.resolutionX, primary.resolutionY) : null,
          maxRefresh ? `${maxRefresh} Hz` : null,
          text(primary?.connection)
        )}
      />
      {displays.length === 0 ? (
        <Empty title="No displays reported" desc="The system did not list any connected display." />
      ) : (
        <>
          <Facts
            items={[
              { label: 'Displays', value: String(displays.length) },
              { label: 'Built-in', value: String(builtIn) },
              { label: 'Primary', value: text(primary?.model) ?? '—' },
              { label: 'Highest refresh', value: maxRefresh ? `${maxRefresh} Hz` : '—' }
            ]}
          />
          <Section title="Arrangement">
            <Panel pad>
              <Arrangement displays={displays} />
            </Panel>
          </Section>
          {displays.map((d, i) => (
            <Section
              key={`${d.displayId ?? d.deviceName ?? i}`}
              title={text(d.model) ?? `Display ${i + 1}`}
              aside={
                <>
                  {d.main ? <Badge tone="info">Primary</Badge> : null}
                  {d.builtin ? <Badge>Built-in</Badge> : null}
                </>
              }
            >
              <Panel>
                <Props
                  items={[
                    { label: 'Native resolution', value: res(d.resolutionX, d.resolutionY) },
                    { label: 'Aspect ratio', value: aspect(d.resolutionX, d.resolutionY) },
                    {
                      label: 'Current mode',
                      value: res(d.currentResX, d.currentResY)
                        ? `${res(d.currentResX, d.currentResY)}${d.currentRefreshRate ? ` at ${d.currentRefreshRate} Hz` : ''}`
                        : null
                    },
                    { label: 'Scale', value: scale(d) },
                    { label: 'Diagonal', value: diagonal(d) },
                    { label: 'Pixel density', value: density(d) },
                    { label: 'Color depth', value: d.pixelDepth ? `${d.pixelDepth}-bit` : null },
                    { label: 'Connection', value: text(d.connection) },
                    { label: 'Vendor', value: text(d.vendor) },
                    { label: 'Vendor ID', value: text(d.vendorId), mono: true },
                    { label: 'Built-in', value: yesNo(d.builtin) },
                    {
                      label: 'Year of manufacture',
                      value: Number(d.productionYear) > 1990 ? String(d.productionYear) : null
                    },
                    {
                      label: 'Position',
                      value:
                        d.positionX !== undefined && d.positionY !== undefined
                          ? `${d.positionX}, ${d.positionY}`
                          : null,
                      hint: 'Top-left corner within the virtual desktop'
                    },
                    { label: 'Device name', value: text(d.deviceName), mono: true },
                    { label: 'Serial', value: text(d.serial), mono: true, copy: true },
                    {
                      label: 'Display ID',
                      value: text(d.displayId),
                      mono: true,
                      copy: true,
                      full: true
                    }
                  ]}
                />
              </Panel>
            </Section>
          ))}
        </>
      )}
    </Page>
  )
}
