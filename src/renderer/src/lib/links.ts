import { sysapi } from './api'

export const LINKS = {
  repo: 'https://github.com/shehari007/SysPeek-systeminfo-electron-app',
  author: 'https://github.com/shehari007',
  systronium: 'https://systronium.com',
  systeminformation: 'https://systeminformation.io'
} as const

/** Opens a link in the default browser (the main process allows http/https only). */
export function openLink(url: string): void {
  void sysapi.openExternal(url).catch(() => {})
}
