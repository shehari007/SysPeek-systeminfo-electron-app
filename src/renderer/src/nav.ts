import type { IconName } from './Components/ui/icons'

export type PageKey =
  | 'overview'
  | 'processes'
  | 'system'
  | 'cpu'
  | 'memory'
  | 'graphics'
  | 'displays'
  | 'storage'
  | 'battery'
  | 'network'
  | 'wifi'
  | 'audio'
  | 'bluetooth'
  | 'usb'
  | 'printers'
  | 'os'
  | 'settings'
  | 'about'

export interface NavItem {
  key: PageKey
  label: string
  icon: IconName
}

export interface NavGroup {
  label: string
  items: NavItem[]
}

export const NAV: NavGroup[] = [
  {
    label: 'Monitor',
    items: [
      { key: 'overview', label: 'Overview', icon: 'pulse' },
      { key: 'processes', label: 'Processes', icon: 'list' }
    ]
  },
  {
    label: 'Hardware',
    items: [
      { key: 'system', label: 'System', icon: 'laptop' },
      { key: 'cpu', label: 'Processor', icon: 'chip' },
      { key: 'memory', label: 'Memory', icon: 'memory' },
      { key: 'graphics', label: 'Graphics', icon: 'gpu' },
      { key: 'displays', label: 'Displays', icon: 'monitor' },
      { key: 'storage', label: 'Storage', icon: 'disk' },
      { key: 'battery', label: 'Battery', icon: 'battery' }
    ]
  },
  {
    label: 'Network',
    items: [
      { key: 'network', label: 'Interfaces', icon: 'globe' },
      { key: 'wifi', label: 'Wi-Fi', icon: 'wifi' }
    ]
  },
  {
    label: 'Peripherals',
    items: [
      { key: 'audio', label: 'Audio', icon: 'speaker' },
      { key: 'bluetooth', label: 'Bluetooth', icon: 'bluetooth' },
      { key: 'usb', label: 'USB', icon: 'usb' },
      { key: 'printers', label: 'Printers', icon: 'printer' }
    ]
  },
  {
    label: 'Software',
    items: [{ key: 'os', label: 'Operating System', icon: 'window' }]
  }
]

export const FOOTER_NAV: NavItem[] = [
  { key: 'settings', label: 'Settings', icon: 'sliders' },
  { key: 'about', label: 'About', icon: 'info' }
]

/** Group and label for the toolbar breadcrumb. */
export function locate(key: PageKey): { group: string; label: string } {
  for (const g of NAV) {
    const item = g.items.find((i) => i.key === key)
    if (item) return { group: g.label, label: item.label }
  }
  const footer = FOOTER_NAV.find((i) => i.key === key)
  return { group: 'SysPeek', label: footer?.label ?? '' }
}
