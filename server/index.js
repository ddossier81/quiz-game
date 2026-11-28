import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createQuizApi } from './quiz-api.js'

// Production server: the quiz API under /api plus the built client from dist/.

const PORT = Number(process.env.PORT) || 3000
const DIST = resolve(fileURLToPath(new URL('../dist', import.meta.url)))
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
}

const api = createQuizApi({ basePath: '/api' })

/**
 * Serves a file from dist/, falling back to index.html.
 *
 * @param {import('node:http').IncomingMessage} req - Request.
 * @param {import('node:http').ServerResponse} res - Response.
 */
async function serveStatic (req, res) {
  const { pathname } = new URL(req.url, 'http://localhost')
  let file = join(DIST, normalize(decodeURIComponent(pathname)))

  // normalize() collapses "..", so anything outside dist/ is a traversal attempt.
  if (!file.startsWith(DIST)) {
    res.writeHead(403).end()
    return
  }

  try {
    if ((await stat(file)).isDirectory()) {
      file = join(file, 'index.html')
      await stat(file)
    }
  } catch {
    file = join(DIST, 'index.html')
  }

  createReadStream(file)
    .on('error', () => {
      res.writeHead(404, { 'Content-Type': 'text/plain' })
      res.end('Not found. Run "npm run build" first.')
    })
    .on('open', () => {
      res.writeHead(200, { 'Content-Type': MIME_TYPES[extname(file)] ?? 'application/octet-stream' })
    })
    .pipe(res)
}

createServer((req, res) => {
  api(req, res, () => serveStatic(req, res))
}).listen(PORT, () => {
  console.log(`Quiz game running at http://localhost:${PORT}`)
})
