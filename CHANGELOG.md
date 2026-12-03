# Changelog

All notable changes to SysPeek are documented here. This project follows [Semantic Versioning](https://semver.org/).

## 2.1.0

A redesign of the whole interface, faster startup, current dependencies, and a native Apple silicon build.

### Added

- New app icon in every format (macOS `.icns`, Windows `.ico`, Linux and window PNGs), drawn from the new SysPeek mark, and a monochrome menu bar icon on macOS that adapts to light and dark menu bars.
- Apple silicon (arm64) macOS build as a `.dmg` and `.zip`, ad-hoc signed so macOS shows the ordinary "unidentified developer" prompt instead of reporting the app as damaged. Windows (x64 installer) and Linux (x64 AppImage and `.deb`) ship alongside it.
- `npm run release:all` builds and verifies every platform from one Apple silicon Mac.
- Credits: "Powered by Systronium Technologies" with the company logo, and "Data by systeminformation", in the status bar and in a new Credits section on the About page.
- Wi-Fi rescan, a Processes pause button, copy buttons on identifiers, and a desktop arrangement diagram on the Displays page.

### Changed

- Redesigned interface. Graphite surfaces with hairline structure, one configurable accent, tabular numbers and a native system font replace the gradient, glow and colored-tile styling. Each page now leads with what the device is, followed by headline facts, live activity, and property lists that hide fields the system did not report.
- New information architecture: Overview and Processes are separate pages, Settings is a full page (still opened with Cmd/Ctrl+,), and hardware inventories (drives, memory modules, network interfaces, Wi-Fi, audio, Bluetooth, USB, printers) are sortable tables with expandable details.
- Ant Design, `@ant-design/icons` and `uplot-react` were removed in favor of a small in-house component set and a direct uPlot wrapper. The renderer JavaScript went from about 3.0 MB to 0.36 MB, and the renderer is now minified.
- Memory "in use" now excludes reclaimable cache everywhere (UI, tray and alerts), so a healthy Mac no longer reads 99%.
- Charts keep their history across page changes, enter from the right edge, show hover readouts, and use a validated, color-vision-safe palette in both themes.
- Dependencies: Electron 45, electron-vite 6, Vite 8, @vitejs/plugin-react 6, electron-store 12, electron-builder 26.18, electron-updater 6.8.12, systeminformation 5.33.31, React 19.3, TypeScript 6.0.3, ESLint 10.16. TypeScript 7 was not adopted because typescript-eslint supports TypeScript below 6.1 only.
- Node 22.12 or newer is required to develop (electron-store 12 and Vite 8).

### Performance

- No splash screen: the window appears as soon as it paints, with live data streaming in while the inventory loads.
- The Wi-Fi scan (about 5 s on macOS) and the tool version sweep (about 2.5 s) no longer block startup; they run when their page opens. The startup inventory now takes under a second on a MacBook Air M4, down from about 5 s.
- Each telemetry tick no longer re-reads CPU identity, and volume usage and temperature are refreshed on slower cadences.

### Fixed

- Disk activity on the dashboard showed operations per second labelled as bytes per second, and always 0 on Windows. Throughput is now real bytes per second (PDH counters on Windows, fsStats elsewhere), with operations shown separately.
- Battery charge was read once at launch; the Battery page now refreshes it.
- The display list could come back empty on macOS when probes ran in parallel; it is retried once.

### Security

- systeminformation 5.33.31 includes the fix for the Windows command injection advisory affecting versions before 5.33.16.
- Build-tool advisories in `tar` and `minimatch` (pulled in by electron-builder) are resolved through npm overrides; `npm audit` reports no vulnerabilities.
- Settings sent from the renderer are validated against known keys and types before they are stored.
- The preload no longer has a non-isolated fallback and uses nothing beyond `electron`, in line with Electron 45's reduced sandboxed preload environment.

## 2.0.0

Version 2 is a full rewrite of the build system and the application architecture.

### Added

- Automatic updates through GitHub releases using electron-updater, with an in app "Restart and Install" prompt and a download progress banner.
- Release tooling that builds installers locally and verifies them before upload. `npm run release:win` packages the installer and then recomputes every sha512 and size in the generated `latest.yml` against the files on disk, so a manifest that does not describe its artifacts is caught before it reaches a user rather than after.
- macOS detects updates but does not install them, because Squirrel refuses an application bundle that is not signed with an Apple Developer ID. Rather than downloading an archive that can never be applied, the update banner links to the releases page.
- Live history charts for CPU and memory built with uPlot.
- System tray with a live CPU and memory readout and quick actions.
- Desktop notifications when CPU temperature, CPU load, memory, or disk usage cross configurable thresholds.
- Settings panel with theme (dark or light), accent color, refresh interval, tray behavior, launch at startup, and alert thresholds. Settings persist with electron-store.
- One click JSON report export of the full machine inventory and live stats.
- Optional "Relaunch as Administrator" on Windows to expose sensor data that requires elevation.
- Window position and size are remembered between sessions.
- A professional animated splash screen.
- A proper application menu with reload, zoom, update check, and help actions.

### Changed

- Build tooling moved from Create React App to electron-vite with Vite 7. Development now has hot reload for both the renderer and the main process.
- The entire codebase is now TypeScript: main process, preload bridge, and all React components, sharing a single IPC contract.
- Live telemetry is gathered on one consolidated interval in the main process and pushed to the renderer, instead of polling from the UI.
- Dependencies upgraded to Electron 43, React 19, Ant Design 6, systeminformation 5.33, electron-builder 26, and TypeScript 6.

### Security

- The renderer is fully sandboxed with context isolation on and Node integration off. `systeminformation` runs only in the main process.
- All access from the UI goes through a small, explicitly whitelisted preload bridge with one function per capability.
- Incoming IPC is validated against the main window.
- A strict Content Security Policy is applied, and navigation and window creation are locked down.
- Removed the insecure `nodeIntegration: true` and `contextIsolation: false` configuration and the direct `window.require` usage in the renderer.
- Removed the deprecated `protocol.registerHttpProtocol` call that no longer exists in current Electron.

## 1.1.0

- New glassmorphism UI, sticky footer, scrollable sidebar.
- Task Manager homepage with live CPU, memory, disk, and network readouts, per core gauges, and process search and sorting.
- Disk grid with a system drive toggle and WiFi scanner improvements.
- Dynamic version and architecture display, plus an About page with GitHub and profile links.
- Splash flow refinements and a maximized main window on start.
