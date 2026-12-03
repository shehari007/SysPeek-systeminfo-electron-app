import { memo } from 'react'
import { Button } from '../ui/controls'
import { locate, type PageKey } from '../../nav'
import { checkForUpdates, exportReport } from '../../lib/actions'

function Toolbar({ page }: { page: PageKey }): React.JSX.Element {
  const { group, label } = locate(page)
  return (
    <div className="toolbar">
      <div className="crumbs">
        <span>{group}</span>
        <span className="crumbs-sep" aria-hidden="true">
          /
        </span>
        <h1>{label}</h1>
      </div>
      <div className="toolbar-actions">
        <Button
          variant="ghost"
          icon="download"
          iconOnly
          label="Check for updates"
          onClick={checkForUpdates}
        />
        <Button variant="ghost" icon="export" onClick={() => void exportReport()}>
          Export report
        </Button>
      </div>
    </div>
  )
}

export default memo(Toolbar)
