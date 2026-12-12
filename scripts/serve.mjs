import http from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'

const root = process.argv[2] || 'dist'
const port = Number(process.argv[3] || 4173)
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
}

http
  .createServer(async (req, res) => {
    const urlPath = decodeURIComponent((req.url || '/').split('?')[0])
    let filePath = join(root, normalize(urlPath).replace(/^(\.\.[/\\])+/, ''))
    if (urlPath === '/' || !extname(filePath)) filePath = join(root, 'index.html')
    try {
      const body = await readFile(filePath)
      res.writeHead(200, { 'Content-Type': types[extname(filePath)] || 'application/octet-stream' })
      res.end(body)
    } catch {
      try {
        const body = await readFile(join(root, 'index.html'))
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
        res.end(body)
      } catch {
        res.writeHead(404)
        res.end('not found')
      }
    }
  })
  .listen(port, () => console.log(`serving ${root} on http://localhost:${port}`))
