import {
  app,
  shell,
  BrowserWindow,
  ipcMain,
  utilityProcess,
  MessageChannelMain,
  protocol,
  net,
  dialog,
  nativeImage
} from 'electron'
import { join } from 'path'
import path from 'node:path'
import fs from 'node:fs'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { pathToFileURL } from 'node:url'
import contextMenu from 'electron-context-menu'
import { getOrCreateEncryptionKey } from './lib/key-manager'
import { EXT_TO_MIME } from '../common/constants/global.constants'
import { MAX_RANGE_CHUNK_SIZE } from '../common/constants/config.constants'

// Prevent Node/Undici web stream cancellation race conditions from popping main process error dialogs
// eslint-disable-next-line @typescript-eslint/no-explicit-any
process.on('uncaughtException', (err: any) => {
  if (
    err?.code === 'ERR_INVALID_STATE' &&
    err?.message?.includes('ReadableStream is already closed')
  ) {
    console.warn('[Main Process] Suppressed stream close race condition:', err.message)
    return
  }

  console.error('[Main Process] Uncaught Exception:', err)
  dialog.showErrorBox(
    'Unexpected Error',
    'A fatal error occurred. The application needs to restart to prevent data corruption.'
  )
  app.exit(1)
})

// Custom media:// protocol
// Must be registered before app.ready
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'media',
    privileges: {
      standard: true, //Tells Chromium to parse media:// URLs the same way it parses http://URLs
      secure: true, //Tells the browser that resources loaded from this protocol are "secure"
      supportFetchAPI: true, //Enables to use fetch('media://...') and XMLHttpRequest on these URLs in React code
      stream: true, //Allows the protocol handler to return a Node.js Stream (which we do internally using net.fetch). Crucial for efficiently loading large videos or images without loading them entirely into memory first.
      bypassCSP: true, //Bypasses the Content Security Policy (CSP).
      corsEnabled: true //Enables proper CORS handling for audio/video range requests
    }
  }
])

function createWindow(): void {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 900,
    height: 670,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform !== 'darwin' ? { icon: nativeImage.createFromPath(icon) } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      spellcheck: true
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Set app user model id for windows
  app.setName('ai-hub')
  electronApp.setAppUserModelId('com.electron')

  // electron-context-menu might be exported as .default in some build environments sets up spell check and copy paste
  const contextMenuFunc =
    (contextMenu as unknown as { default?: typeof contextMenu }).default || contextMenu
  if (typeof contextMenuFunc === 'function') {
    contextMenuFunc({
      showInspectElement: is.dev
    })
  }

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // ─── Register media:// protocol handler ────────────────────────
  // Serves files from APP_USER_DATA/media/ so the renderer can use
  // <img src="media://profile/avatar.png"> directly.
  const mediaRoot = path.join(app.getPath('userData'), 'media')

  protocol.handle('media', async (request) => {
    // media://profile/avatar.png → profile/avatar.png
    const url = new URL(request.url)
    // Combine host + pathname for the relative path and decode URI components
    // e.g. media://profile-img/my_avatar.png → "profile-img/my_avatar.png"
    const host = decodeURIComponent(url.host) //  decodeURIComponent  so that node js extracts correct path even with "_" and emojis
    const pathname = decodeURIComponent(url.pathname)
    const relativePath = (host + pathname).replace(/^\/*/, '')

    // Security: prevent path traversal
    if (relativePath.includes('..')) {
      return new Response('Forbidden', { status: 403 })
    }

    const absolutePath = path.join(mediaRoot, relativePath)

    // Verify file is within media root
    const mediaRootWithSep = mediaRoot.endsWith(path.sep) ? mediaRoot : mediaRoot + path.sep
    if (!absolutePath.startsWith(mediaRootWithSep) && absolutePath !== mediaRoot) {
      return new Response('Forbidden', { status: 403 })
    }

    if (!fs.existsSync(absolutePath)) {
      return new Response('Not found', { status: 404 })
    }

    try {
      const stat = fs.statSync(absolutePath)
      // Add validation to ensure the path points to a file, not a directory.
      if (!stat.isFile()) {
        return new Response('Not a file', { status: 400 })
      }

      const rangeHeader = request.headers.get('Range')
      if (rangeHeader) {
        const fileSize = stat.size
        const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim())

        if (!match || fileSize === 0) {
          return new Response(null, {
            status: 416,
            headers: { 'Content-Range': `bytes */${fileSize}` }
          })
        }

        const [, startStr, endStr] = match
        let start: number
        let end: number

        if (startStr === '' && endStr === '') {
          return new Response(null, {
            status: 416,
            headers: { 'Content-Range': `bytes */${fileSize}` }
          })
        } else if (startStr === '') {
          // Suffix range: bytes=-<length>
          const suffixLength = Number.parseInt(endStr, 10)
          if (Number.isNaN(suffixLength) || suffixLength <= 0) {
            return new Response(null, {
              status: 416,
              headers: { 'Content-Range': `bytes */${fileSize}` }
            })
          }
          start = Math.max(0, fileSize - suffixLength)
          end = fileSize - 1
        } else {
          start = Number.parseInt(startStr, 10)
          end = endStr ? Number.parseInt(endStr, 10) : fileSize - 1
        }

        if (
          Number.isNaN(start) ||
          Number.isNaN(end) ||
          start < 0 ||
          start >= fileSize ||
          end < start
        ) {
          return new Response(null, {
            status: 416,
            headers: { 'Content-Range': `bytes */${fileSize}` }
          })
        }

        end = Math.min(end, fileSize - 1, start + MAX_RANGE_CHUNK_SIZE - 1)
        const chunkSize = end - start + 1
        const ext = path.extname(absolutePath).replace('.', '').toLowerCase()
        const mime = EXT_TO_MIME[ext] ?? 'application/octet-stream'

        if (request.method === 'HEAD') {
          return new Response(null, {
            status: 206,
            headers: {
              'Content-Type': mime,
              'Content-Range': `bytes ${start}-${end}/${fileSize}`,
              'Accept-Ranges': 'bytes',
              'Content-Length': String(chunkSize),
              'Cache-Control': 'no-cache'
            }
          })
        }

        // Read the requested slice into a bounded buffer instead of wrapping fs.createReadStream()
        // so aborted seeks never trigger ERR_INVALID_STATE: ReadableStream is already closed.
        const fileHandle = await fs.promises.open(absolutePath, 'r')
        try {
          const buffer = Buffer.allocUnsafe(chunkSize)
          const { bytesRead } = await fileHandle.read(buffer, 0, chunkSize, start)
          const actualEnd = start + bytesRead - 1
          return new Response(new Uint8Array(buffer.buffer, buffer.byteOffset, bytesRead), {
            status: 206,
            headers: {
              'Content-Type': mime,
              'Content-Range': `bytes ${start}-${actualEnd}/${fileSize}`,
              'Accept-Ranges': 'bytes',
              'Content-Length': String(bytesRead),
              'Cache-Control': 'no-cache'
            }
          })
        } finally {
          await fileHandle.close()
        }
      }

      // Non-Range requests (images, avatars, normal fetches) keep using Chromium's native net.fetch.
      return net.fetch(pathToFileURL(absolutePath).toString()).catch(() => {
        return new Response('Failed to read file', { status: 500 })
      })
    } catch {
      return new Response('Failed to read file stats', { status: 500 })
    }
  })

  // In dev, the worker reads ENCRYPTION_KEY from .env via env.ts.
  // In packaged builds, resolve/generate it in main via OS safeStorage.
  // explicit check is required since ENCRYPTION_KEY will be undefined at this stage
  const encryptionKey = is.dev ? process.env.ENCRYPTION_KEY : getOrCreateEncryptionKey()

  // Spawn worker process
  const worker = utilityProcess.fork(join(__dirname, 'worker.js'), [], {
    stdio: 'pipe',
    env: {
      ...process.env,
      APP_USER_DATA: app.getPath('userData'),
      APP_RESOURCES_PATH: app.isPackaged ? process.resourcesPath : app.getAppPath(),
      ...(encryptionKey ? { ENCRYPTION_KEY: encryptionKey } : {}) // set the env
    }
  })

  worker.on('spawn', () => {
    console.log('Worker spawned')
  })

  worker.on('error', (err) => {
    console.error('Worker error:', err)
  })

  worker.on('exit', (code) => {
    console.error('Worker exited with code:', code)
  })

  if (worker.stdout) {
    worker.stdout.on('data', (data) => {
      console.log(`[Worker Output]: ${data}`)
    })
  }

  if (worker.stderr) {
    worker.stderr.on('data', (data) => {
      console.error(`[Worker Error]: ${data}`)
    })
  }

  // Counter for unique stream request IDs
  let streamRequestId = 0

  // Handle regular (non-streaming) Hono requests from renderer
  ipcMain.handle('hono-request', async (_event, { path, method, body }) => {
    return new Promise((resolve, reject) => {
      const { port1, port2 } = new MessageChannelMain()
      const chunks: string[] = []

      worker.postMessage({ type: 'hono-request', path, method, body }, [port2])

      // Single timeout — this is a non-streaming handler, so there are no chunks
      // to reset an inactivity timer. One overall cap is sufficient.
      const TIMEOUT_MS = 5 * 60 * 1_000 // 5 minutes

      const timeout = setTimeout(() => {
        port1.close()
        reject(new Error('Worker request timed out'))
      }, TIMEOUT_MS)

      port1.on('message', (msgEvent) => {
        const msg = msgEvent.data

        if (msg.type === 'complete') {
          clearTimeout(timeout)
          // If chunks were buffered, concatenate them; otherwise use complete data
          resolve(chunks.length > 0 ? chunks.join('') : msg.data)
          port1.close()
        } else if (msg.type === 'end') {
          clearTimeout(timeout)
          resolve(chunks.join(''))
          port1.close()
        } else if (msg.type === 'error') {
          clearTimeout(timeout)
          reject(new Error(msg.data))
          port1.close()
        } else if (msg.type === 'chunk') {
          // Buffer chunks — don't resolve or close yet
          chunks.push(msg.data)
        } else {
          // Unknown message type — buffer as fallback
          chunks.push(msg.data)
        }
      })
      port1.start()
    })
  })

  // Handle streaming Hono requests - returns requestId immediately,
  // then sends chunks and end signal as events.
  // Uses a readiness handshake: buffer worker messages until the renderer
  // signals it has attached listeners via 'stream-ready-{requestId}'.
  ipcMain.handle('hono-stream-request', async (event, { path, method, body }) => {
    const { port1, port2 } = new MessageChannelMain()
    const requestId = ++streamRequestId

    // Buffer for messages that arrive before renderer is ready
    let rendererReady = false
    const bufferedMessages: Array<{ type: string; data?: unknown; status?: number }> = []

    // Activity-based timeout: resets on each chunk, so long-running AI ops
    // (image gen, video gen) stay alive as long as data is flowing.
    let inactivityTimeout: ReturnType<typeof setTimeout>
    const INACTIVITY_MS = 300_000 // 5 minutes

    const cleanup = (): void => {
      clearTimeout(inactivityTimeout)
      ipcMain.removeAllListeners(`stream-ready-${requestId}`)
      ipcMain.removeAllListeners(`stream-abort-${requestId}`)
    }

    const resetInactivityTimeout = (): void => {
      clearTimeout(inactivityTimeout)
      inactivityTimeout = setTimeout(() => {
        event.sender.send(`stream-error-${requestId}`, 'Stream inactive for 5 minutes')
        event.sender.send(`stream-end-${requestId}`)
        port1.close()
        cleanup()
      }, INACTIVITY_MS)
    }

    const forwardMessage = (msg: { type: string; data?: unknown; status?: number }): void => {
      if (msg.type === 'chunk') {
        resetInactivityTimeout()
        event.sender.send(`stream-chunk-${requestId}`, msg.data)
      } else if (msg.type === 'end') {
        cleanup()
        event.sender.send(`stream-end-${requestId}`)
        port1.close()
      } else if (msg.type === 'error') {
        cleanup()
        event.sender.send(`stream-error-${requestId}`, msg.data)
        port1.close()
      } else if (msg.type === 'complete') {
        cleanup()
        if (msg.status && msg.status >= 400) {
          const payload = msg.data as { message?: string; error?: unknown } | null
          const errorMsg =
            payload?.message ??
            (typeof payload?.error === 'string'
              ? payload.error
              : payload?.error
                ? JSON.stringify(payload.error)
                : `Request failed with status ${msg.status}`)
          event.sender.send(`stream-error-${requestId}`, errorMsg)
        } else {
          event.sender.send(`stream-chunk-${requestId}`, JSON.stringify(msg.data))
          event.sender.send(`stream-end-${requestId}`)
        }
        port1.close()
      }
    }

    // Start the initial inactivity timeout
    resetInactivityTimeout()

    // Listen for renderer ready signal, then flush buffer
    ipcMain.once(`stream-ready-${requestId}`, () => {
      rendererReady = true
      for (const msg of bufferedMessages) {
        forwardMessage(msg)
      }
      bufferedMessages.length = 0
    })

    worker.postMessage({ type: 'hono-request', path, method, body }, [port2])

    port1.on('message', (msgEvent) => {
      const msg = msgEvent.data
      if (rendererReady) {
        forwardMessage(msg)
      } else {
        bufferedMessages.push(msg)
      }
    })
    port1.start()

    // Listen for renderer abort signal (user pressed Stop)
    ipcMain.once(`stream-abort-${requestId}`, () => {
      cleanup()
      // Signal the worker to cancel its reader loop before closing the port
      port1.postMessage({ type: 'abort' })
      port1.close()
      // Send a stream-end so the renderer's ReadableStream closes gracefully
      event.sender.send(`stream-end-${requestId}`)
    })

    // Return the requestId immediately so the renderer can set up listeners
    return { requestId }
  })

  // Handle file download takes a relative path
  // shows the native Save dialog, and copies the file to the chosen destination.
  ipcMain.handle('download-file', async (_event, relativePath: string) => {
    //prevent a Path Traversal attack
    const cleaned = relativePath.replace(/^[/\\]+/, '')
    const sourcePath = path.resolve(mediaRoot, cleaned)
    const mediaRootWithSep = mediaRoot.endsWith(path.sep) ? mediaRoot : mediaRoot + path.sep

    if (!sourcePath.startsWith(mediaRootWithSep) && sourcePath !== mediaRoot) {
      return { success: false, error: 'Invalid file path' }
    }

    if (!fs.existsSync(sourcePath)) {
      return { success: false, error: 'File not found' }
    }

    const ext = path.extname(sourcePath)
    const defaultName = `ai-image-${Date.now()}${ext}`

    const { filePath, canceled } = await dialog.showSaveDialog({
      defaultPath: path.join(app.getPath('pictures'), defaultName),
      filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif'] }]
    })

    if (canceled || !filePath) {
      return { success: false, canceled: true }
    }

    try {
      await fs.promises.copyFile(sourcePath, filePath)
      return { success: true, filePath }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  createWindow()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
