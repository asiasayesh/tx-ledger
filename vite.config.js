import { readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'
import { svelte } from '@sveltejs/vite-plugin-svelte'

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
const drop = ['content-encoding', 'content-length', 'transfer-encoding', 'vary']
const bare = async (res, headers = new Headers(res.headers)) => {
  drop.map((h) => headers.delete(h))
  return new Response(await res.blob(), { status: res.status, headers })
}
const fill = (box) =>
  Promise.all(
    files.map((url) =>
      fetch(url).then((res) =>
        res.ok ? bare(res).then((clean) => box.put(url, clean)) : Promise.reject(new Error(url)),
      ),
    ),
  )
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(cache).then(fill).then(() => self.skipWaiting()))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== cache).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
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
  optimizeDeps: { exclude: ['@sqlite.org/sqlite-wasm'] },
  plugins: [
    svelte({ compilerOptions: { runes: true } }),
    {
      apply: 'build',
      enforce: 'post',
      generateBundle(_, bundle) {
        const names = readdirSync(pub).sort()
        const items = Object.values(bundle).sort((a, b) => a.fileName.localeCompare(b.fileName))
        const files = [...new Set([base, ...names.map((name) => `${base}${name}`), ...items.map((item) => `${base}${item.fileName}`)])]
        const ver = [worker.toString(), files.join('\0'), ...names.map((name) => readFileSync(`${pub}/${name}`)), ...items.map((item) => item.source ?? item.code ?? '')]
          .reduce((hash, part) => hash.update(part), createHash('sha256'))
          .digest('hex')
          .slice(0, 8)
        this.emitFile({
          fileName: 'sw.js',
          source: worker(ver, files),
          type: 'asset',
        })
      },
      name: 'shell',
    },
  ],
  resolve: { alias: { '@': fileURLToPath(new URL('src', import.meta.url)) } },
  worker: { format: 'es' },
})
