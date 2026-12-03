import { useEffect, useState } from 'react'
import type { UpdateStatus } from '@shared/ipc'
import { sysapi, updater } from '../../lib/api'
import { consumeManualCheck } from '../../lib/actions'
import { toast } from '../../lib/toast'
import { Button } from '../ui/controls'
import { Icon } from '../ui/icons'
import { MiniBar } from '../ui/kit'

/** A slim bar under the toolbar that appears only while an update needs attention. */
export default function UpdateBanner(): React.JSX.Element | null {
  const [status, setStatus] = useState<UpdateStatus | null>(null)
  const [dismissed, setDismissed] = useState<string | null>(null)

  useEffect(() => {
    updater
      .getStatus()
      .then(setStatus)
      .catch(() => {})
    return updater.onStatus((next) => {
      setStatus(next)
      if (next.state === 'not-available' && consumeManualCheck()) {
        toast({ tone: 'good', title: 'SysPeek is up to date' })
      }
      if (next.state === 'error') consumeManualCheck()
    })
  }, [])

  if (!status) return null
  const { state, version } = status
  const label = version ? `SysPeek ${version}` : 'A new version'
  const key = `${state}:${version ?? ''}`
  if (dismissed === key) return null

  const close = (
    <Button
      variant="ghost"
      icon="close"
      iconOnly
      label="Dismiss"
      onClick={() => setDismissed(key)}
    />
  )

  if (state === 'error') {
    return (
      <div className="banner" data-tone="bad" role="alert">
        <Icon name="alert" className="banner-icon" />
        <div className="banner-text">
          <span className="banner-title">Update check failed</span>
          <span className="banner-desc" title={status.error ?? undefined}>
            {status.error ?? 'Unknown error while checking for updates.'}
          </span>
        </div>
        {close}
      </div>
    )
  }

  // macOS can learn about an update but not install an unsigned build, so it
  // links to the release instead of showing a download that would never start.
  if (state === 'available' && status.manualDownload) {
    return (
      <div className="banner" role="status">
        <Icon name="download" className="banner-icon" />
        <div className="banner-text">
          <span className="banner-title">{label} is available</span>
          <span className="banner-desc">Download it from the releases page to update.</span>
        </div>
        <Button
          variant="primary"
          size="sm"
          icon="external"
          onClick={() => void sysapi.openExternal(status.releaseUrl).catch(() => {})}
        >
          Open releases
        </Button>
        {close}
      </div>
    )
  }

  if (state === 'available' || state === 'downloading') {
    return (
      <div className="banner" role="status">
        <Icon name="download" className="banner-icon" />
        <div className="banner-text">
          <span className="banner-title">Downloading {label}</span>
          <span className="banner-desc num">{status.percent}%</span>
        </div>
        <div className="banner-progress">
          <MiniBar percent={status.percent} />
        </div>
      </div>
    )
  }

  if (state === 'downloaded') {
    return (
      <div className="banner" role="status">
        <Icon name="check" className="banner-icon" />
        <div className="banner-text">
          <span className="banner-title">{label} is ready</span>
          <span className="banner-desc">Restart SysPeek to finish updating.</span>
        </div>
        <Button variant="primary" size="sm" icon="refresh" onClick={() => updater.installNow()}>
          Restart and update
        </Button>
        {close}
      </div>
    )
  }

  return null
}
