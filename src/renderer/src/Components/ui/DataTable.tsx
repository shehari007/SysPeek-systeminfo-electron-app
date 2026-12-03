import { Fragment, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { Icon } from './icons'

export interface Column<T> {
  key: string
  title: string
  /** Fixed width (px or CSS length). The table uses a fixed layout so live
   *  updates never make columns jump; leave one column without a width. */
  width?: number | string
  numeric?: boolean
  render: (row: T) => ReactNode
  /** Plain-text value for the cell tooltip when it may be truncated. */
  tip?: (row: T) => string | undefined
  sort?: (a: T, b: T) => number
}

type SortDir = 'asc' | 'desc'

interface DataTableProps<T> {
  label: string
  rows: T[]
  columns: Column<T>[]
  rowKey: (row: T, index: number) => string | number
  defaultSort?: { key: string; dir: SortDir }
  /** Renders an expandable detail row under each row. */
  detail?: (row: T) => ReactNode
  maxHeight?: number | string
  empty?: ReactNode
}

export function DataTable<T>({
  label,
  rows,
  columns,
  rowKey,
  defaultSort,
  detail,
  maxHeight,
  empty
}: DataTableProps<T>): React.JSX.Element {
  const [sort, setSort] = useState<{ key: string; dir: SortDir } | null>(defaultSort ?? null)
  const [open, setOpen] = useState<Set<string | number>>(() => new Set())

  const sorted = useMemo(() => {
    if (!sort) return rows
    const col = columns.find((c) => c.key === sort.key)
    if (!col?.sort) return rows
    const factor = sort.dir === 'asc' ? 1 : -1
    return [...rows].sort((a, b) => col.sort!(a, b) * factor)
  }, [rows, columns, sort])

  const toggleSort = (col: Column<T>): void => {
    setSort((prev) =>
      prev?.key === col.key
        ? { key: col.key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
        : { key: col.key, dir: col.numeric ? 'desc' : 'asc' }
    )
  }

  const toggleRow = (key: string | number): void => {
    setOpen((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const scrollStyle: CSSProperties | undefined = maxHeight ? { maxHeight } : undefined

  return (
    <div className="table-scroll" style={scrollStyle}>
      <table className="table" aria-label={label}>
        <colgroup>
          {columns.map((c) => (
            <col key={c.key} style={c.width !== undefined ? { width: c.width } : undefined} />
          ))}
        </colgroup>
        <thead>
          <tr>
            {columns.map((c) => {
              const active = sort?.key === c.key
              return (
                <th
                  key={c.key}
                  scope="col"
                  className={c.numeric ? 'is-num' : undefined}
                  aria-sort={
                    active ? (sort!.dir === 'asc' ? 'ascending' : 'descending') : undefined
                  }
                >
                  {c.sort ? (
                    <button type="button" className="th-sort" onClick={() => toggleSort(c)}>
                      <span className="truncate">{c.title}</span>
                      {active ? (
                        <Icon name={sort!.dir === 'asc' ? 'chevronUp' : 'chevronDown'} size={12} />
                      ) : null}
                    </button>
                  ) : (
                    c.title
                  )}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length}
                className="is-muted"
                style={{ height: 64, textAlign: 'center' }}
              >
                {empty ?? 'Nothing to show'}
              </td>
            </tr>
          ) : (
            sorted.map((row, index) => {
              const key = rowKey(row, index)
              const expanded = open.has(key)
              return (
                <Fragment key={key}>
                  <tr>
                    {columns.map((c, ci) => {
                      const content = c.render(row)
                      return (
                        <td
                          key={c.key}
                          className={c.numeric ? 'is-num' : undefined}
                          title={c.tip?.(row)}
                        >
                          {ci === 0 && detail ? (
                            <button
                              type="button"
                              className="row-toggle"
                              aria-expanded={expanded}
                              onClick={() => toggleRow(key)}
                            >
                              <Icon name="chevronRight" size={13} className="chev" />
                              <span className="truncate">{content}</span>
                            </button>
                          ) : (
                            content
                          )}
                        </td>
                      )
                    })}
                  </tr>
                  {detail && expanded ? (
                    <tr className="row-detail">
                      <td colSpan={columns.length}>{detail(row)}</td>
                    </tr>
                  ) : null}
                </Fragment>
              )
            })
          )}
        </tbody>
      </table>
    </div>
  )
}
