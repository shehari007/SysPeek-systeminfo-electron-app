import { useEffect, useMemo, useRef } from 'react'
import uPlot from 'uplot'
import 'uplot/dist/uPlot.min.css'
import { token, useTheme } from '../../lib/theme'
import { formatClock } from '../../lib/format'
import { HISTORY_SAMPLES } from '../../lib/live'

export type SeriesColor = 'series-1' | 'series-2' | 'series-3'

export interface ChartSeries {
  label: string
  values: (number | null)[]
  color: SeriesColor
}

interface TimeSeriesProps {
  /** Sample times in seconds. */
  t: number[]
  series: ChartSeries[]
  height: number
  /** Fixed top of the y scale (100 for percentages). */
  yMax?: number
  /** Smallest top for an auto-scaled axis, so idle noise is not magnified. */
  yFloor?: number
  /** Formats a value for the tooltip. */
  format: (v: number) => string
  /** Short formatter for axis ticks. Axes and grid show only when given. */
  axisFormat?: (v: number) => string
  /** Place y ticks on binary steps (1 KB, 2 KB, 512 KB...) for byte values. */
  bytes?: boolean
  label: string
}

const MIN_WINDOW = 30

// Tick steps for byte axes: 1, 2, 5, 10, 20, 50, 100, 200, 500 of each binary unit.
const BYTE_INCRS = [0, 1, 2, 3, 4].flatMap((p) =>
  [1, 2, 5, 10, 20, 50, 100, 200, 500].map((m) => m * Math.pow(1024, p))
)

function withAlpha(hex: string, alpha: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex)
  if (!m) return hex
  const n = Number.parseInt(m[1], 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
}

/**
 * A streaming line/area chart on uPlot. The chart is built once per theme and
 * shape; each telemetry tick only pushes new data with setData, which is what
 * keeps a dashboard of these cheap to run every second.
 */
export default function TimeSeries({
  t,
  series,
  height,
  yMax,
  yFloor = 1,
  format,
  axisFormat,
  bytes = false,
  label
}: TimeSeriesProps): React.JSX.Element {
  const theme = useTheme()
  const boxRef = useRef<HTMLDivElement>(null)
  const tipRef = useRef<HTMLDivElement>(null)
  const plotRef = useRef<uPlot | null>(null)

  const data = useMemo<uPlot.AlignedData>(
    () => [t, ...series.map((s) => s.values)] as uPlot.AlignedData,
    [t, series]
  )

  // Latest values and formatters for callbacks that live as long as the chart.
  const dataRef = useRef(data)
  const formatRef = useRef(format)
  const axisFormatRef = useRef(axisFormat)
  useEffect(() => {
    dataRef.current = data
    formatRef.current = format
    axisFormatRef.current = axisFormat
  })

  const shape = series.map((s) => `${s.label}:${s.color}`).join('|')
  const withAxes = Boolean(axisFormat)

  useEffect(() => {
    const box = boxRef.current
    const tip = tipRef.current
    if (!box || !tip) return

    const colors = series.map((s) => token(`--${s.color}`))
    const font = `11px ${token('--font-ui')}`
    const axisInk = token('--axis-ink')
    const grid = token('--grid')
    const surface = token('--surface')

    // Tooltip rows are built once and updated by textContent on hover.
    tip.textContent = ''
    const time = document.createElement('div')
    time.className = 'chart-tip-time'
    tip.append(time)
    const rows = series.map((s, i) => {
      const row = document.createElement('div')
      row.className = 'chart-tip-row'
      const keyEl = document.createElement('i')
      keyEl.className = 'key-line'
      keyEl.style.setProperty('--c', colors[i])
      const value = document.createElement('b')
      const name = document.createElement('span')
      name.textContent = s.label
      row.append(keyEl, value, name)
      tip.append(row)
      return value
    })

    const showTip = (u: uPlot): void => {
      const idx = u.cursor.idx
      if (idx == null || u.cursor.left == null || u.cursor.left < 0) {
        tip.hidden = true
        return
      }
      const d = dataRef.current
      const ts = d[0][idx]
      time.textContent = typeof ts === 'number' ? formatClock(ts * 1000) : ''
      rows.forEach((el, i) => {
        const v = d[i + 1]?.[idx]
        el.textContent = typeof v === 'number' ? formatRef.current(v) : '—'
      })
      tip.hidden = false
      const overLeft = u.over.offsetLeft
      const x = overLeft + u.cursor.left
      const w = tip.offsetWidth
      const left = x + 14 + w > box.clientWidth ? x - 14 - w : x + 14
      tip.style.left = `${Math.max(0, left)}px`
    }

    const opts: uPlot.Options = {
      width: Math.max(box.clientWidth, 50),
      height,
      legend: { show: false },
      padding: withAxes ? [10, 4, 0, 6] : [6, 0, 0, 0],
      cursor: {
        y: false,
        drag: { x: false, y: false, setScale: false },
        points: { size: 7, width: 2, fill: surface }
      },
      scales: {
        // The window spans at least MIN_WINDOW samples, so the first readings
        // enter from the right edge instead of being stretched across the
        // chart, then grows with the history up to its full length.
        x: {
          time: true,
          range: (_u, min, max): uPlot.Range.MinMax => {
            const ts = dataRef.current[0] as number[]
            const step = ts.length >= 2 ? ts[ts.length - 1] - ts[ts.length - 2] : 2
            const end = max ?? Date.now() / 1000
            const span = Math.max(end - (min ?? end), step * (MIN_WINDOW - 1))
            return [end - Math.min(span, step * (HISTORY_SAMPLES - 1)), end]
          }
        },
        y: {
          range: (_u, _min, max): uPlot.Range.MinMax =>
            yMax !== undefined ? [0, yMax] : [0, Math.max(yFloor, (max ?? 0) * 1.15)]
        }
      },
      axes: withAxes
        ? [
            {
              stroke: axisInk,
              font,
              size: 26,
              space: 110,
              gap: 6,
              grid: { show: false },
              ticks: { show: false },
              values: (_u, splits) => splits.map((v) => formatClock(v * 1000))
            },
            {
              side: 1,
              stroke: axisInk,
              font,
              size: 60,
              gap: 8,
              space: 34,
              incrs: bytes ? BYTE_INCRS : undefined,
              grid: { stroke: grid, width: 1 },
              ticks: { show: false },
              values: (_u, splits) => splits.map((v) => axisFormatRef.current?.(v) ?? String(v))
            }
          ]
        : [{ show: false }, { show: false }],
      series: [
        {},
        ...series.map((s, i) => ({
          label: s.label,
          stroke: colors[i],
          width: 2,
          fill: withAlpha(colors[i], 0.1),
          points: { show: false },
          spanGaps: false
        }))
      ],
      hooks: {
        setCursor: [showTip]
      }
    }

    const plot = new uPlot(opts, dataRef.current, box)
    plotRef.current = plot
    const leave = (): void => {
      tip.hidden = true
    }
    plot.over.addEventListener('mouseleave', leave)

    const observer = new ResizeObserver(() => {
      const width = box.clientWidth
      if (width > 0 && width !== plot.width) plot.setSize({ width, height })
    })
    observer.observe(box)

    return () => {
      observer.disconnect()
      plot.over.removeEventListener('mouseleave', leave)
      plot.destroy()
      plotRef.current = null
    }
    // The chart is rebuilt only when its shape or the theme changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme, shape, height, yMax, yFloor, withAxes, bytes])

  useEffect(() => {
    plotRef.current?.setData(data)
  }, [data])

  const latest = series
    .map((s) => {
      const v = s.values[s.values.length - 1]
      return `${s.label} ${typeof v === 'number' ? format(v) : 'no data'}`
    })
    .join(', ')

  return (
    <div className="chart" role="img" aria-label={`${label}: ${latest}`}>
      <div ref={boxRef} style={{ height }} />
      <div ref={tipRef} className="chart-tip" hidden />
    </div>
  )
}
