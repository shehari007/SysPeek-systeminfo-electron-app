import { loadTone } from '../../lib/format'

/** Per-core load as a row of columns, one per logical processor. */
export default function CoreBars({
  cores,
  height = 72
}: {
  cores: number[]
  height?: number
}): React.JSX.Element {
  // Very many cores wrap onto rows of 32 so each column stays readable.
  const columns = Math.max(1, Math.min(cores.length, 32))
  return (
    <div
      className="cores"
      role="list"
      aria-label="Load per logical core"
      style={{ ['--n' as string]: columns, ['--core-h' as string]: `${height}px` }}
    >
      {cores.map((load, i) => {
        const tone = loadTone(load, 85, 95)
        return (
          <div className="core" role="listitem" key={i} title={`Core ${i}: ${load.toFixed(0)}%`}>
            <div className="core-bar">
              <div
                className="core-fill"
                style={{
                  height: `${Math.max(0, Math.min(100, load))}%`,
                  background: tone ? `var(--${tone})` : undefined
                }}
              />
            </div>
            <span className="core-label">{i}</span>
          </div>
        )
      })}
    </div>
  )
}
