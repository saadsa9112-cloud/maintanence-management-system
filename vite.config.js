import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import fs from 'fs'
import path from 'path'

const BRIDGE_FILE = path.resolve('I:/building maintanence/.local-bridge-sync.json')

function localBridgePlugin() {
  return {
    name: 'local-bridge-sync',
    configureServer(server) {
      server.middlewares.use('/__local-bridge', (req, res, next) => {
        res.setHeader('Content-Type', 'application/json')

        if (req.url === '/pull' && req.method === 'GET') {
          try {
            if (fs.existsSync(BRIDGE_FILE)) {
              const raw = fs.readFileSync(BRIDGE_FILE, 'utf-8')
              res.end(raw || JSON.stringify({ pendingSync: false, data: null }))
            } else {
              res.end(JSON.stringify({ pendingSync: false, data: null }))
            }
          } catch (e) {
            res.statusCode = 500
            res.end(JSON.stringify({ error: e.message }))
          }
          return
        }

        if ((req.url === '/push' || req.url === '/ack') && req.method === 'POST') {
          let body = ''
          req.on('data', chunk => { body += chunk })
          req.on('end', () => {
            try {
              if (req.url === '/push') {
                const parsed = JSON.parse(body || '{}')
                const payload = {
                  data: parsed.data,
                  updatedAt: parsed.updatedAt || Date.now(),
                  source: parsed.source || 'original',
                  pendingSync: true
                }
                fs.writeFileSync(BRIDGE_FILE, JSON.stringify(payload), 'utf-8')
                res.end(JSON.stringify({ ok: true, updatedAt: payload.updatedAt }))
              } else {
                if (fs.existsSync(BRIDGE_FILE)) {
                  const existing = JSON.parse(fs.readFileSync(BRIDGE_FILE, 'utf-8') || '{}')
                  existing.pendingSync = false
                  existing.syncedAt = Date.now()
                  fs.writeFileSync(BRIDGE_FILE, JSON.stringify(existing), 'utf-8')
                }
                res.end(JSON.stringify({ ok: true }))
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
