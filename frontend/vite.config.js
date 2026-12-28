import { defineConfig } from 'vite'
import { createRequire } from 'node:module'
import { dirname, relative, isAbsolute } from 'node:path'

// Only dev.mjs runs the API inside Vite's process. Standalone proxies
// and preview servers must never open a second database.
function watchLocalApi() {
  return {
    name: 'choi-vui-local-api',
    apply: 'serve',
    configureServer(vite) {
      const load = createRequire(import.meta.url)
      const entry = load.resolve('../backend/server.js')
      const request = load.resolve('../backend/request.js')
      const api = load.cache[entry]?.exports
      if (!api?.listening) return
      const root = dirname(entry)
      const local = file => {
        const path = relative(root, file)
        return !isAbsolute(path) && !path.startsWith('..') && path.endsWith('.js')
      }
      let timer
      function refresh() {
        try {
          for (const file of Object.keys(load.cache)) {
            if (local(file) && file !== entry) delete load.cache[file]
          }
          // Keep the listening socket and database, including active sessions.
          const handler = load(request)(api.db)
          const [previous] = api.listeners('request')
          api.off('request', previous)
          api.on('request', handler)
        } catch (error) {
          vite.config.logger.error(String(error))
        }
      }
      vite.watcher.add(root)
      vite.watcher.on('change', file => {
        if (!local(file)) return
        clearTimeout(timer)
        timer = setTimeout(refresh, 100)
      })
      vite.httpServer?.once('close', () => clearTimeout(timer))
      if (!load.cache[request]) refresh()
    }
  }
}

const proxy = {
  '/api': {
    target: process.env.API_TARGET || 'http://127.0.0.1:3001',
    rewrite: path => path.slice(4)
  }
}
export default defineConfig({
  plugins: [watchLocalApi()],
  server: { host: '127.0.0.1', port: 3319, strictPort: true, proxy },
  preview: { proxy }
})
