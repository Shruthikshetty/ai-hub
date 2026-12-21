/**
 * This sets up the hono app and worker
 * it runs separately from the main process
 * and handles all the requests from the renderer process
 */
import configureOpenApi from './config/open-api-config'
import createApp from './lib/create-app'
import base from './routes/index.route'
import profile from './routes/profile/profile.index'
import { serve } from '@hono/node-server'
import chat from './routes/chat/chat.index'
import media from './routes/media/media.index'
import model from './routes/model/model.index'
import provider from './routes/provider/provider.index'
import conversation from './routes/conversation/conversation.index'
import message from './routes/message/message.index'
import image from './routes/image-gen/image-gen.index'
import video from './routes/video-gen/video-gen.index'
import tts from './routes/tts/tts.index'
import connector from './routes/connector/connector.index'
import mcp from './routes/mcp/mcp.index'
import toolIntegration from './routes/tool-integration/tool-integration.index'
import { startupBoot } from './lib/startup'
import { shutdownApp } from './lib/shutdown'

import { runMigrations } from './db/migrate'
import { seed } from './db/seed'

// create hono app
const app = createApp()

// run migrations
const migrationPromise =
  process.env.NODE_ENV === 'development'
    ? Promise.resolve()
    : runMigrations()
        .then(() => seed())
        .catch((err) => {
          console.error('Migration/Seed failed:', err)
          process.exit(1)
        })

// Run background startup tasks (e.g. auto-start connectors) without blocking app/API readiness
migrationPromise.then(() => {
  startupBoot().catch((err) => {
    console.error('[Worker] Startup boot error:', err)
  })
})

// configure open api; requests wait for this to settle
const openApiPromise = configureOpenApi(app).catch((err) => {
  console.error('[Worker] OpenAPI setup failed:', err)
})

// all routes go here
const routes = [
  base,
  profile,
  chat,
  media,
  model,
  provider,
  conversation,
  message,
  image,
  video,
  tts,
  connector,
  mcp,
  toolIntegration
]

routes.forEach((route) => {
  if (route === base) {
    app.route('/', route)
    return
  }
  // for all other routes add /api prefix
  app.route('/api', route)
})

// expose the app for local development only, after OpenAPI routes are registered
if (process.env.NODE_ENV === 'development') {
  openApiPromise.then(() => {
    serve({
      fetch: app.fetch,
      port: 3000, // local dev only
      hostname: '127.0.0.1' // only allow requests from same machine
    })
  })
}

// listen to message from main process this will be used to send request to hono app
process.parentPort.on('message', async (e) => {
  const port = e.ports[0]
  const { type, path, method, body } = e.data

  if (type === 'hono-request') {
    await Promise.all([migrationPromise, openApiPromise])

    // AbortController lets us cancel the upstream fetch when the user presses Stop
    const abortController = new AbortController()

    // Listen for an abort signal forwarded from main (user pressed Stop)
    const onAbort = (msgEvent: Electron.MessageEvent): void => {
      if (msgEvent.data?.type === 'abort') {
        abortController.abort()
      }
    }
    port.on('message', onAbort)
    port.start()

    try {
      const res = await app.fetch(
        new Request(`http://localhost${path}`, {
          method,
          headers: body ? { 'Content-Type': 'application/json' } : undefined,
          body: body ? JSON.stringify(body) : undefined,
          signal: abortController.signal
        })
      )
      const contentType = res.headers.get('content-type') || ''
      if (contentType.includes('application/json')) {
        const result = await res.json()
        port.postMessage({ type: 'complete', data: result, status: res.status })
        port.close()
      } else if (res.body) {
        // Stream the response chunks back through the port
        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        try {
          while (true) {
            // Check abort before each read
            if (abortController.signal.aborted) break
            const { done, value } = await reader.read()
            if (done) break
            port.postMessage({ type: 'chunk', data: decoder.decode(value, { stream: true }) })
          }
        } finally {
          // Always cancel the reader on exit (abort or natural end)
          reader.cancel()
        }

        if (!abortController.signal.aborted) {
          // Flush any remaining buffered bytes from incomplete multi-byte UTF-8 sequences
          const remaining = decoder.decode()
          if (remaining) {
            port.postMessage({ type: 'chunk', data: remaining })
          }
          port.postMessage({ type: 'end' })
        }
        port.close()
      } else {
        port.postMessage({ type: 'complete', data: null })
        port.close()
      }
    } catch (error) {
      // Suppress abort errors — they are expected when the user presses Stop
      if (abortController.signal.aborted) {
        port.close()
        return
      }
      console.error('Worker request failed:', error)
      port.postMessage({ type: 'error', data: String(error) })
      port.close()
    }
  }
})

// Clean up background services and child processes on worker shutdown
process.on('beforeExit', async () => {
  await shutdownApp()
})
// triggered when the process is terminated by signal from parent system
process.on('SIGTERM', async () => {
  await shutdownApp()
  process.exit(0)
})
// triggered when user presses Ctrl + C
process.on('SIGINT', async () => {
  await shutdownApp()
  process.exit(0)
})
