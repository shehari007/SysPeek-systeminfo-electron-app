/**
 * The app's icon set: one stroke weight, one 24-unit grid, drawn for SysPeek so
 * the whole interface speaks with the same line. Shapes are expressed as path
 * data only, which keeps each icon a single <path>.
 */

function circle(cx: number, cy: number, r: number): string {
  return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`
}

function rect(x: number, y: number, w: number, h: number, r = 0): string {
  if (!r) return `M${x} ${y}h${w}v${h}h${-w}z`
  return (
    `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}` +
    `a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}` +
    `v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`
  )
}

const PATHS = {
  pulse: 'M3 12h4l3-7 4 14 3-7h4',
  list: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',
  laptop: `${rect(4, 5, 16, 11, 1.5)}M2 19.5h20`,
  chip: `${rect(6, 6, 12, 12, 1.5)}${rect(9.5, 9.5, 5, 5)}M9.5 3v3M14.5 3v3M9.5 18v3M14.5 18v3M3 9.5h3M3 14.5h3M18 9.5h3M18 14.5h3`,
  memory: `${rect(2.5, 6.5, 19, 10, 1.5)}M7 10v3M12 10v3M17 10v3M5.5 16.5v3M9.5 16.5v3M14.5 16.5v3M18.5 16.5v3`,
  gpu: `${rect(2.5, 5.5, 19, 12, 1.5)}${circle(9, 11.5, 3)}M15 9.5h3.5M15 13.5h3.5M5.5 17.5v3`,
  monitor: `${rect(3, 4, 18, 12, 1.5)}M8.5 20h7M12 16v4`,
  disk: 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
  battery: `${rect(2.5, 7, 17, 10, 2)}${rect(5.5, 10, 6, 4)}M22 10.5v3`,
  globe: `${circle(12, 12, 9)}M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z`,
  wifi: 'M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01',
  speaker: 'M11 5 6.5 9H3v6h3.5l4.5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13',
  bluetooth: 'M7 7l10 10-5 5V2l5 5L7 17',
  usb: `M12 3v15${circle(12, 19.5, 1.8)}M12 14.5l-4-3V8.5${circle(8, 7, 1.5)}M12 12l4-3V6.5${rect(14.75, 3.5, 2.5, 2.5)}`,
  printer: `M6.5 9V3.5h11V9${rect(3, 9, 18, 8, 1.5)}${rect(6.5, 14, 11, 7)}`,
  window: `${rect(3, 4, 18, 16, 2)}M3 9h18M6.5 6.5h.01M9.5 6.5h.01`,
  sliders: `M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1${circle(15, 6, 2)}${circle(9, 12, 2)}${circle(17, 18, 2)}`,
  info: `${circle(12, 12, 9)}M12 11v5.5M12 7.75h.01`,
  export: 'M12 3v12M7 8l5-5 5 5M5 14v5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5',
  refresh: 'M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5',
  download: 'M12 3v12M7 10l5 5 5-5M5 20h14',
  search: `${circle(11, 11, 6.5)}M20 20l-4.25-4.25`,
  copy: `${rect(8.5, 8.5, 12, 12, 1.5)}M15.5 8.5V5A1.5 1.5 0 0 0 14 3.5H5A1.5 1.5 0 0 0 3.5 5v9A1.5 1.5 0 0 0 5 15.5h3.5`,
  check: 'M5 12.5l4.5 4.5L19 7.5',
  chevronRight: 'M9.5 6l6 6-6 6',
  chevronDown: 'M6 9.5l6 6 6-6',
  chevronUp: 'M6 14.5l6-6 6 6',
  alert: 'M12 3.5 2.5 20h19zM12 10v4.5M12 17.5h.01',
  close: 'M6 6l12 12M18 6 6 18',
  external: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
  shield: 'M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z',
  pause: 'M8.5 5v14M15.5 5v14',
  play: 'M7 5l12 7-12 7z',
  code: 'M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 4l-3 16',
  bug: `${rect(7, 8, 10, 12, 5)}M12 12v8M7 13H3M21 13h-4M7 17H4M20 17h-3M9 8a3 3 0 0 1 6 0M5 5l3 3M19 5l-3 3`,
  user: `${circle(12, 8, 4)}M4 21a8 8 0 0 1 16 0`
} as const

export type IconName = keyof typeof PATHS

interface IconProps {
  name: IconName
  size?: number
  className?: string
  label?: string
}

export function Icon({ name, size = 16, className, label }: IconProps): React.JSX.Element {
  return (
    <svg
      className={className ? `icon ${className}` : 'icon'}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <path d={PATHS[name]} />
    </svg>
  )
}

/**
 * The application icon artwork (as in the Dock and taskbar): a graphite tile,
 * the instrument trace, and the live sample point in the brand blue.
 */
export function AppIcon({ size = 52 }: { size?: number }): React.JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="app-icon-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2b2b31" />
          <stop offset="1" stopColor="#121215" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="22" height="22" rx="5" fill="url(#app-icon-bg)" />
      <rect
        x="1.25"
        y="1.25"
        width="21.5"
        height="21.5"
        rx="4.75"
        fill="none"
        stroke="#fff"
        strokeOpacity="0.1"
        strokeWidth="0.5"
      />
      <path
        d="M5 13h3.5l2-5 3 8.5 2-5H19"
        fill="none"
        stroke="#f4f4f6"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="19" cy="11.5" r="1.37" fill="#3b82f6" stroke="#1d1d22" strokeWidth="0.35" />
    </svg>
  )
}

/**
 * The SysPeek mark: a solid tile carrying a single instrument trace. It reads as
 * "live signal" at 16px and stays legible as a monochrome glyph.
 */
export function BrandMark({ size = 22 }: { size?: number }): React.JSX.Element {
  return (
    <svg
      className="brand-mark"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="1" y="1" width="22" height="22" rx="6" fill="currentColor" />
      <path
        d="M5 13h3.5l2-5 3 8.5 2-5H19"
        fill="none"
        stroke="var(--canvas)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
