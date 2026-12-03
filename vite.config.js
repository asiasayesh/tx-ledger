import { createHash } from 'node:crypto'
import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const base = '/tx-ledger/'
const pub = fileURLToPath(new URL('public', import.meta.url))
const worker = (ver, files) => `const cache = 'shell-${ver}'
const root = ${JSON.stringify(base)}
const files = ${JSON.stringify(files)}
const pass = (req) => {
  const url = new URL(req.url)
  return (
    req.method === 'GET' &&
    url.origin === location.origin &&
    url.protocol !== 'blob:' &&
    !url.pathname.endsWith('/sw.js')
  )
}
const fill = (box) =>
  Promise.all(
    files.map((url) =>
      fetch(url).then((res) =>
        res.ok ? box.put(url, res) : Promise.reject(new Error(url)),
      ),
    ),
  )
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(cache).then(fill))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== cache).map((k) => caches.delete(k))),
    ),
  )
})
self.addEventListener('fetch', (e) => {
  if (!pass(e.request)) return
  const key = e.request.mode === 'navigate' ? root : e.request
  e.respondWith(caches.match(key).then((hit) => hit || fetch(key)))
})
`

export default defineConfig({
  base,
  plugins: [
    {
      name: 'shell',
      apply: 'build',
      enforce: 'post',
      generateBundle(_, bundle) {
        const files = [
          ...new Set([
            base,
            ...readdirSync(pub).map((name) => `${base}${name}`),
            ...Object.values(bundle).map((item) => `${base}${item.fileName}`),
          ]),
        ]
        const ver = createHash('sha256')
          .update(files.join('\0'))
          .digest('hex')
          .slice(0, 8)
        this.emitFile({
          type: 'asset',
          fileName: 'sw.js',
          source: worker(ver, files),
        })
      },
    },
  ],
  resolve: { alias: { '@': fileURLToPath(new URL('src', import.meta.url)) } },
  optimizeDeps: { exclude: ['@sqlite.org/sqlite-wasm'] },
  worker: { format: 'es' },
})
