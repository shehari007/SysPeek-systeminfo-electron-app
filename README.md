<div align="center">
  <a href="https://choosealicense.com/licenses/mit/">
    <img src="https://img.shields.io/badge/LICENSE-MIT-blue?style=flat-square" alt="MIT License">
  </a>
  <img src="https://img.shields.io/badge/version-2.1.0-brightgreen?style=flat-square" alt="Version 2.1.0">
  <img src="https://img.shields.io/badge/Electron-45-47848F?style=flat-square&logo=electron&logoColor=white" alt="Electron 45">
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-6-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 6">
</div>

<br/>

<div align="center">
  <img src="https://github.com/shehari007/SysPeek-systeminfo-electron-app/blob/main/resources/icon.png?raw=true" height="220px" width="220px" alt="SysPeek logo">
</div>

# SysPeek System Information Viewer

SysPeek is a modern, secure, cross platform desktop app for inspecting and monitoring your machine in one place. Version 2 is a full rewrite of the tooling and architecture: a Vite powered build, a hardened Electron process model, live streaming telemetry, and automatic updates delivered through GitHub releases.

## What is new in v2.0.0

Version 2 rebuilds everything under the interface, and the interface itself has since been redesigned as a quiet, information-first instrument: graphite surfaces, hairline structure, tabular numbers, sortable tables and streaming charts, in dark and light themes.

- **New build system.** Create React App is replaced by [electron-vite](https://electron-vite.org/), giving instant hot reload for both the UI and the main process.
- **Hardened security model.** The renderer no longer touches Node. `systeminformation` runs only in the main process, and the UI talks to it through a locked down, context isolated, sandboxed preload bridge.
- **Full TypeScript.** The main process, the preload bridge, and every React component are typed, with a single shared IPC contract.
- **Automatic updates.** Built in updater backed by GitHub releases, with an in app "download and restart" flow and a verified release process that checks every installer against its update manifest before publishing.
- **Live history charts, a system tray, threshold notifications, a settings panel, theme and accent options, report export, and opt in elevated access.**
- **Latest dependencies.** Electron 45, React 19, systeminformation 5.33, Vite 8, TypeScript 6.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Desktop shell | Electron 45 |
| Build tooling | electron-vite 6, Vite 8 (Rolldown) |
| UI | React 19, uPlot, a small in-house component set (no UI framework) |
| Language | TypeScript 6 |
| System data | [systeminformation](https://systeminformation.io/) 5 |
| Packaging and updates | electron-builder 26, electron-updater 6 |
| Settings storage | electron-store |

## Features

- Live overview: CPU, memory, disk and network throughput with streaming charts, per core load, memory composition and volume usage
- Detailed pages for System, Processor, Memory, Graphics, Displays (with a desktop arrangement diagram), Storage (SMART and NVMe wear), Battery, Network, Wi-Fi, Audio, Bluetooth, USB, Printers and the Operating System
- Process explorer with filtering, sorting and pause
- System tray with live CPU and memory readout, plus quick actions
- Desktop notifications when CPU temperature, CPU load, memory, or disk usage cross configurable thresholds
- Settings: theme (dark or light), accent color, refresh interval, tray behavior, launch at startup, and alert thresholds
- Export a full JSON report of the machine at any time
- Automatic updates from GitHub releases with an in app restart prompt
- Optional "Relaunch as Administrator" on Windows to expose sensor data that requires elevation
- Window position and size are remembered between sessions

## Screenshots

<div align="center">
  <img src="./screenshots/1.png" alt="SysPeek overview" width="100%">
  <br>
  <em>Overview: live CPU, memory, network and disk with streaming charts, per core load, memory composition and volumes</em>
</div>

<br/>

<div align="center">
  <table>
    <tr>
      <td align="center" width="50%">
        <img src="./screenshots/3.png" alt="Processor page" width="100%">
        <br>
        <em>Processor: live load history, per core load, specification and cache</em>
      </td>
      <td align="center" width="50%">
        <img src="./screenshots/2.png" alt="Processes page" width="100%">
        <br>
        <em>Processes: filter, sort and pause the busiest processes</em>
      </td>
    </tr>
    <tr>
      <td align="center" width="50%">
        <img src="./screenshots/6.png" alt="Memory page" width="100%">
        <br>
        <em>Memory: usage history, composition and installed modules</em>
      </td>
      <td align="center" width="50%">
        <img src="./screenshots/4.png" alt="Storage page" width="100%">
        <br>
        <em>Storage: throughput, volumes and drive health</em>
      </td>
    </tr>
    <tr>
      <td align="center" width="50%">
        <img src="./screenshots/8.png" alt="Network page" width="100%">
        <br>
        <em>Network: throughput and every interface with its addressing</em>
      </td>
      <td align="center" width="50%">
        <img src="./screenshots/5.png" alt="System page" width="100%">
        <br>
        <em>System: machine, motherboard, firmware and enclosure</em>
      </td>
    </tr>
  </table>
</div>

<br/>

<div align="center">
  <img src="./screenshots/7.png" alt="SysPeek in the light theme" width="100%">
  <br>
  <em>Light theme</em>
</div>

<sub>Serial numbers, UUIDs, addresses and the host name in these screenshots are replaced with placeholders.</sub>

## Getting Started

Prerequisites: Node 22.12 or newer and npm. Electron 45 downloads its binary the first time it runs rather than during `npm install`.

```bash
git clone https://github.com/shehari007/SysPeek-systeminfo-electron-app.git
cd SysPeek-systeminfo-electron-app
npm install
npm run dev
```

`npm run dev` launches the app in Electron with hot reload for both the renderer and the main process.

### Useful scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start the app in development with hot reload |
| `npm run build` | Type check and bundle main, preload, and renderer into `out/` |
| `npm run typecheck` | Run the TypeScript compiler across both project references |
| `npm run lint` | Lint the codebase with ESLint 10 flat config |
| `npm run format` | Format the codebase with Prettier |
| `npm run build:win` | Build a Windows NSIS installer |
| `npm run build:mac` | Build a macOS dmg and zip |
| `npm run build:linux` | Build a Linux AppImage and deb |

## Building installers

Installers are produced by electron-builder and land in the `release/` folder.

```bash
npm run build:win     # Windows installer (.exe)
npm run build:linux   # Linux AppImage and .deb
npm run build:mac     # macOS .dmg and .zip for Apple silicon (arm64)
```

### Installing on macOS

The macOS build is ad-hoc signed, not signed with an Apple Developer ID, so the first launch of a downloaded copy shows "SysPeek can't be opened because Apple cannot check it for malicious software". Right-click (or Control-click) SysPeek in Applications and choose **Open**, or allow it under **System Settings > Privacy & Security**. You only need to do this once.

## Automatic updates

SysPeek ships with `electron-updater` wired to GitHub releases. Publishing an update is three steps:

1. Bump `version` in `package.json`.
2. Run `npm run release:win`. This packages the installer and verifies the generated `latest.yml`, recomputing each sha512 and size against the files on disk.
3. Attach the installer, its `.blockmap` and `latest.yml` to a GitHub release, then publish it.

`latest.yml` is the whole feed. It carries the version and the sha512 of each installer, and clients refuse an update whose hash does not match, so the installer and the manifest must come from the same build.

Installed clients check for updates on launch, download in the background, and offer a "Restart and Install" prompt. macOS is the exception: it detects updates but links out to the releases page instead, because installing one requires an Apple Developer ID signature.

[RELEASE.md](RELEASE.md) is the full checklist. See [docs/AUTO_UPDATE.md](docs/AUTO_UPDATE.md) for signing notes and the mechanism underneath.

## Security model

SysPeek follows the Electron security checklist. See [SECURITY.md](SECURITY.md) for details.

- `contextIsolation` is on, `sandbox` is on, and `nodeIntegration` is off.
- The renderer never imports Node modules. All privileged work happens in the main process.
- The renderer talks to the main process only through a small, explicitly whitelisted preload bridge (one function per capability, no generic passthrough).
- Incoming IPC is validated against the main window before it is handled.
- A strict Content Security Policy is applied, and navigation and new window creation are locked down.

## Project structure

```text
src/
  main/        Electron main process (windows, IPC, tray, updater, polling)
  preload/     Context bridge exposing a typed, whitelisted API
  shared/      IPC channel names and shared TypeScript types
  renderer/    React UI (Vite root)
    src/
      Components/   Pages, layout (sidebar, toolbar, status bar), charts, ui kit
      lib/          Live data store, formatting, theme and preload access
      styles/       Design tokens and stylesheets
```

## Architecture and contributing

Development setup, the IPC contract, and coding conventions live in [CONTRIBUTING.md](CONTRIBUTING.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Changelog

See [CHANGELOG.md](CHANGELOG.md).

## Credits

- **Powered by [Systronium Technologies](https://systronium.com).** SysPeek is designed, built and maintained by Systronium Technologies.
- **Hardware data by [systeminformation](https://systeminformation.io)**, the open source library by Sebastian Hildebrandt (MIT), which does the heavy lifting of reading hardware, sensors and the operating system.
- Built with [Electron](https://www.electronjs.org/), [React](https://react.dev/) and [uPlot](https://github.com/leeoniya/uPlot).

## License

[MIT](https://choosealicense.com/licenses/mit/)

## Feedback

If you have any feedback, reach out at shehariyar@gmail.com. If you like the project, a star is always appreciated.

## Liked my dedication? Buy me a coffee

<a href="https://www.buymeacoffee.com/shehari007">Buy Me A Coffee</a>
