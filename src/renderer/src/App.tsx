import { useCallback, useEffect, useRef, useState } from 'react'
import type { StaticInfo, SystemMeta, AppSettings } from '@shared/ipc'
import { sysapi } from './lib/api'
import { applyTheme } from './lib/theme'
import type { PageKey } from './nav'
import Sidebar from './Components/Layout/Sidebar'
import Toolbar from './Components/Layout/Toolbar'
import StatusBar from './Components/Layout/StatusBar'
import Toaster from './Components/Layout/Toaster'
import UpdateBanner from './Components/Updates/UpdateBanner'
import { Empty, Loading, Page } from './Components/ui/kit'
import Overview from './Components/Overview/Overview'
import Processes from './Components/Processes/Processes'
import SystemInfo from './Components/SystemInfo/SystemInfo'
import CPU from './Components/CPU/CPU'
import MemoryInfo from './Components/MemoryInfo/MemoryInfo'
import Graphics from './Components/Graphics/Graphics'
import Display from './Components/Display/Display'
import StorageDevices from './Components/StorageDevices/StorageDevices'
import Battery from './Components/Battery/Battery'
import NetworkInterfaces from './Components/NetworkInterfaces/NetworkInterfaces'
import WifiNetworks from './Components/WifiNetworks/WifiNetworks'
import Audio from './Components/Audio/Audio'
import Bluetooth from './Components/Bluetooth/Bluetooth'
import USB from './Components/USB/USB'
import Printers from './Components/Printers/Printers'
import OS from './Components/OS/OS'
import Settings from './Components/Settings/Settings'
import About from './Components/About/About'

export default function App(): React.JSX.Element {
  const [staticInfo, setStaticInfo] = useState<StaticInfo | null>(null)
  const [meta, setMeta] = useState<SystemMeta | null>(null)
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState<PageKey>('overview')
  const contentRef = useRef<HTMLDivElement>(null)

  // Settings and metadata are instant; the inventory loads behind the UI.
  useEffect(() => {
    let mounted = true
    Promise.all([sysapi.getSettings(), sysapi.getMeta()])
      .then(([s, m]) => {
        if (!mounted) return
        setSettings(s)
        setMeta(m)
      })
      .catch(() => {})
    sysapi
      .getStatic()
      .then((data) => {
        if (mounted) setStaticInfo(data)
      })
      .catch((err: unknown) => {
        if (mounted)
          setError(err instanceof Error ? err.message : 'Failed to read system information')
      })
    return () => {
      mounted = false
    }
  }, [])

  useEffect(() => sysapi.onSettingsChange(setSettings), [])
  useEffect(() => sysapi.onOpenSettings(() => setPage('settings')), [])

  useEffect(() => {
    if (settings) applyTheme(settings.theme, settings.accentColor)
  }, [settings])

  // Each page starts at the top.
  useEffect(() => {
    if (contentRef.current) contentRef.current.scrollTop = 0
  }, [page])

  const updateSettings = useCallback(async (patch: Partial<AppSettings>) => {
    setSettings(await sysapi.setSettings(patch))
  }, [])

  const renderPage = (): React.JSX.Element => {
    // Live and app pages render straight away; hardware pages wait for the
    // inventory, which loads behind the UI.
    switch (page) {
      case 'overview':
        return <Overview info={staticInfo} settings={settings} onChangeSettings={updateSettings} />
      case 'processes':
        return <Processes settings={settings} />
      case 'wifi':
        return <WifiNetworks />
      case 'settings':
        return <Settings settings={settings} meta={meta} onChange={updateSettings} />
      case 'about':
        return <About meta={meta} />
    }
    if (error) {
      return (
        <Page>
          <Empty title="System information could not be read" desc={error} />
        </Page>
      )
    }
    if (!staticInfo) return <Loading label="Reading hardware inventory…" />
    switch (page) {
      case 'system':
        return <SystemInfo info={staticInfo} />
      case 'cpu':
        return <CPU info={staticInfo} />
      case 'memory':
        return <MemoryInfo info={staticInfo} />
      case 'graphics':
        return <Graphics info={staticInfo} />
      case 'displays':
        return <Display info={staticInfo} />
      case 'storage':
        return <StorageDevices info={staticInfo} settings={settings} />
      case 'battery':
        return <Battery info={staticInfo} />
      case 'network':
        return <NetworkInterfaces info={staticInfo} />
      case 'audio':
        return <Audio info={staticInfo} />
      case 'bluetooth':
        return <Bluetooth info={staticInfo} />
      case 'usb':
        return <USB info={staticInfo} />
      case 'printers':
        return <Printers info={staticInfo} />
      case 'os':
        return <OS info={staticInfo} />
      default:
        return <Overview info={staticInfo} settings={settings} onChangeSettings={updateSettings} />
    }
  }

  return (
    <div className="app">
      <Sidebar
        current={page}
        host={staticInfo?.osInfo?.hostname?.replace(/\.local$/i, '')}
        onNavigate={setPage}
      />
      <main className="main">
        <Toolbar page={page} />
        <UpdateBanner />
        <div className="content" ref={contentRef}>
          {renderPage()}
        </div>
      </main>
      <StatusBar meta={meta} staticInfo={staticInfo} settings={settings} />
      <Toaster />
    </div>
  )
}
