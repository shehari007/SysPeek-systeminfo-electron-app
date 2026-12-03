import { resolve } from 'node:path'
import { defineConfig } from 'electron-vite'
import react from '@vitejs/plugin-react'

const shared = resolve('src/shared')

// electron-vite splits the build into three independent bundles: main (Node),
// preload (sandboxed CJS) and renderer (Chromium). In main and preload, runtime
// dependencies stay external by default (`build.externalizeDeps`) and load from
// node_modules at runtime instead of being inlined.
export default defineConfig({
  main: {
    // electron-store 9+ ships as ESM only, so it is a devDependency that gets
    // bundled into the CommonJS main build (only `dependencies` stay external).
    // That is simpler and safer than converting the whole main process to ESM,
    // and it keeps a second copy out of the packaged node_modules.
    resolve: { alias: { '@shared': shared } }
  },
  preload: {
    resolve: { alias: { '@shared': shared } }
  },
  renderer: {
    root: 'src/renderer',
    resolve: {
      alias: {
        '@renderer': resolve('src/renderer/src'),
        '@shared': shared
      }
    },
    plugins: [react()],
    build: {
      // electron-vite leaves the renderer unminified by default. Minifying it
      // roughly halves the JavaScript Chromium has to parse at every launch.
      minify: true,
      rolldownOptions: {
        input: { index: resolve('src/renderer/index.html') }
      }
    }
  }
})
