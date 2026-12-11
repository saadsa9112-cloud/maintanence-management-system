import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import fs from 'fs'
import path from 'path'

const BRIDGE_FILE = path.resolve('I:/building maintanence/.local-bridge-sync.json')

function readBridge() {
  try {
    if (fs.existsSync(BRIDGE_FILE)) {
      return JSON.parse(fs.readFileSync(BRIDGE_FILE, 'utf-8') || '{}')
    }
  } catch (e) {}
  return {}
}

function writeBridge(obj) {
  fs.writeFileSync(BRIDGE_FILE, JSON.stringify(obj), 'utf-8')
}

function localBridgePlugin() {
  return {
    name: 'local-bridge-sync',
    configureServer(server) {
      server.middlewares.use('/__local-bridge', (req, res, next) => {
        res.setHeader('Content-Type', 'application/json')

        if (req.url === '/pull' && req.method === 'GET') {
          try {
            const bridge = readBridge()
            res.end(JSON.stringify({
              pendingSync: Boolean(bridge.pendingSync),
              pendingData: bridge.pendingData || null,
              updatedAt: bridge.updatedAt || 0,
              seedData: bridge.seedData || null,
              seedUpdatedAt: bridge.seedUpdatedAt || 0
            }))
          } catch (e) {
            res.statusCode = 500
            res.end(JSON.stringify({ error: e.message }))
          }
          return
        }

        if ((req.url === '/seed' || req.url === '/push' || req.url === '/ack') && req.method === 'POST') {
          let body = ''
          req.on('data', chunk => { body += chunk })
          req.on('end', () => {
            try {
              const parsed = JSON.parse(body || '{}')
              const bridge = readBridge()

              if (req.url === '/seed' && parsed.data) {
                bridge.seedData = parsed.data
                bridge.seedUpdatedAt = Date.now()
                writeBridge(bridge)
                res.end(JSON.stringify({ ok: true, seedUpdatedAt: bridge.seedUpdatedAt }))
              } else if (req.url === '/push' && parsed.data) {
                bridge.pendingData = parsed.data
                bridge.updatedAt = parsed.updatedAt || Date.now()
                bridge.source = 'original'
                bridge.pendingSync = true
                writeBridge(bridge)
                res.end(JSON.stringify({ ok: true, updatedAt: bridge.updatedAt }))
              } else if (req.url === '/ack') {
                bridge.pendingSync = false
                bridge.pendingData = null
                bridge.syncedAt = Date.now()
                writeBridge(bridge)
                res.end(JSON.stringify({ ok: true }))
              } else {
                res.end(JSON.stringify({ ok: false }))
              }
            } catch (e) {
              res.statusCode = 500
              res.end(JSON.stringify({ error: e.message }))
            }
          })
          return
        }

        next()
      })
    }
  }
}

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    localBridgePlugin(),
  ],
  build: {
    cssMinify: false
  }
})
