# Architecture

SysPeek is split into three isolated parts that electron-vite builds independently: the main process, the preload bridge, and the renderer.

## Process model

```text
+-------------------+        contextBridge         +----------------------+
|   Renderer (UI)   |  <------------------------>  |   Preload (bridge)   |
|  React + uPlot    |     window.sysapi / updater  |  whitelisted funcs   |
+-------------------+                              +----------+-----------+
                                                              | ipcRenderer.invoke / on
                                                              v
                                                   +----------------------+
                                                   |     Main process     |
                                                   |  systeminformation   |
                                                   |  store, tray, updater|
                                                   +----------------------+
```

The renderer never touches Node. It calls typed functions on `window.sysapi` and `window.updater`, which the preload defines. The preload forwards each call to the main process over a named IPC channel. The main process is the only place that reads hardware, touches the file system, or talks to the OS.

## Modules

### Main (`src/main`)

- `index.ts` owns the app lifecycle: it creates the main window with the secure `webPreferences` and shows it as soon as it has painted (there is no splash screen; data streams in behind the UI), applies the Content Security Policy, locks down navigation, registers IPC handlers, runs the single consolidated polling loop, and wires the tray, menu, and updater.
- `sysinfo.ts` gathers data with `systeminformation`. `getStatic` returns the one time hardware inventory (cached). The two slow probes, the Wi-Fi scan and the tool version sweep, are not part of it: `getWifiNetworks` and `getVersions` run when their page opens. `getDynamic` returns the live snapshot that gets pushed to the UI; values that change slowly (CPU identity, volume usage, temperature) are cached so each tick only pays for what moves. `getProcesses` returns the sorted process list and `getBattery` re-reads charge state.
- `perfcounters.ts` streams Windows performance counters through `typeperf` for the live CPU clock and disk throughput, which systeminformation cannot read there. `sensors.ts` is the Windows sensor bridge (LibreHardwareMonitor, ACPI).
- `store.ts` persists settings and window bounds with electron-store (ESM only since v9, so it is bundled into the CommonJS main build). Settings patches from the renderer are sanitized before they are stored.
- `updater.ts` wires electron-updater events to the renderer and exposes check and install actions.
- `tray.ts`, `menu.ts`, and `elevate.ts` handle the tray icon, the application menu, and the Windows elevation relaunch.

### Preload (`src/preload`)

- `index.ts` builds the `sysapi` and `updater` objects and exposes them with `contextBridge`. It is the only file allowed to use `ipcRenderer`. Each method maps to exactly one channel.
- `index.d.ts` declares the `window.sysapi` and `window.updater` globals so the renderer is fully typed.

### Shared (`src/shared`)

- `ipc.ts` is the single source of truth. It holds the channel name constants and the TypeScript interfaces for every payload (`StaticInfo`, `DynamicStats`, `ProcessInfo`, `AppSettings`, `UpdateStatus`, and the `SysApi` and `UpdaterApi` bridge shapes).

### Renderer (`src/renderer`)

- `src/App.tsx` bootstraps settings, metadata, and the static inventory, and renders the shell (sidebar, toolbar, status bar, update banner, toasts) and the current page. Navigation is defined once in `src/nav.ts`.
- `src/Components/ui` is the design system: `kit.tsx` (page, sections, panels, property lists, metrics, meters, badges), `controls.tsx` (buttons, switch, select, segmented, range, search), `DataTable.tsx` (sortable tables with expandable detail rows) and `icons.tsx` (the icon set and brand mark). There is no third-party UI framework.
- `src/Components/Charts/TimeSeries.tsx` wraps uPlot directly. Charts are built once per theme and only receive `setData` on each tick.
- `src/styles` holds the design tokens (`tokens.css`) and the stylesheets. Colors for data series were validated for color vision deficiency and contrast in both themes.
- `src/lib/live.ts` keeps the latest sample and a rolling history in a module store, so charts keep their history across page changes and only live components re-render on a tick.
- `src/lib/api.ts` re-exports the preload bridge so components import `sysapi` and `updater` from one place.

## Data flow

Static hardware data is fetched once through `sysapi.getStatic()` and passed to the detail pages as props. Live telemetry is computed on one interval in the main process and pushed to the renderer through `sysapi.onStats()`, which keeps the dashboard and the history charts current without the UI polling anything. The refresh interval is a setting, so changing it in the panel updates the main process loop.
