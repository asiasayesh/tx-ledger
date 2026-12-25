import { t } from '@/i18n.svelte.js'

const file = 'db.sqlite'
const folder = 'backups'
const json = 'application/vnd.github+json'
const version = '2026-03-10'
const slotRe = /^[0-2]\.sqlite$/
const wait = 20_000

const repoOf = (raw = localStorage.repo ?? '') => {
  const m = raw.trim().match(/^(?:https?:\/\/github\.com\/)?([^/\s]+)\/([^/\s#?]+?)(?:\.git)?\/?$/)
  return m && { owner: m[1], repo: m[2] }
}

const online = () => localStorage.remote === 'on'
const headers = (accept = json, pat = localStorage.pat ?? '') => ({
  Accept: accept,
  Authorization: `Bearer ${pat}`,
  'Content-Type': 'application/json',
  'X-GitHub-Api-Version': version,
})
const api = (spec, suffix = '') => `https://api.github.com/repos/${spec.owner}/${spec.repo}${suffix}`
const reject = (code) => Promise.reject(Object.assign(new Error(t[code] ?? code), { code }))
const stamp = () => new Date().toISOString().slice(0, 16).replace('T', ' ')
const day = () => new Date().toLocaleDateString('sv')
export const slot = () => {
  const [y, m, d] = day().split('-').map(Number)
  return `${Math.floor(Date.UTC(y, m - 1, d) / 864e5) % 3}`
}
export const snap = () => `${folder}/${slot()}.sqlite`
const hit = (url, opt = {}) => fetch(url, { ...opt, signal: AbortSignal.timeout(wait) })
const limited = (res) => res.status === 429 || (res.status === 403 && (res.headers.get('retry-after') || res.headers.get('x-ratelimit-remaining') === '0'))
const codeOf = (res, table, miss) => (limited(res) ? 'remoteBusy' : (table[res.status] ?? (res.ok ? null : miss)))
const fileCode = { 404: 'remoteEmpty' }
const repoCode = { 401: 'remoteDenied', 403: 'remoteDenied' }
const readRepo = async (spec, pat) => {
  const res = await hit(api(spec), { headers: headers(json, pat) })
  const fault = codeOf(res, repoCode, 'remoteMissing')
  const body = fault ? null : await res.json()
  return { body, fault: fault ?? (body.private ? null : 'remotePublic') }
}
const readPath = (spec, path, accept, pat) => hit(api(spec, `/contents/${path}`), { headers: headers(accept, pat) })

export const check = async (raw = (localStorage.repo ?? '').trim(), pat = localStorage.pat ?? '') => {
  const spec = repoOf(raw)
  if (!raw || !pat) return 'remoteNeed'
  if (!spec) return 'remoteBad'
  const { fault } = await readRepo(spec, pat)
  if (fault) return fault
  const found = await readPath(spec, file, 'application/vnd.github.object+json', pat)
  return codeOf(found, fileCode, 'remoteDenied') ?? 'remoteOk'
}

const open = async () => {
  if (!online()) return null
  const spec = repoOf()
  if (!spec || !localStorage.pat) return reject('remoteNeed')
  const { body, fault } = await readRepo(spec)
  if (fault) return reject(fault)
  return { branch: body.default_branch, owner: spec.owner, repo: spec.repo }
}

const meta = async (spec, path = file) => {
  const res = await readPath(spec, path, 'application/vnd.github.object+json')
  if (res.status === 404) return null
  const fault = codeOf(res, fileCode, 'remoteDenied')
  if (fault) return reject(fault)
  return res.json()
}

export const draft = async (path = file) => {
  const spec = await open()
  if (!spec) return null
  const prev = await meta(spec, path)
  return {
    branch: spec.branch,
    headers: headers(),
    message: `backup ${stamp()}`,
    sha: prev?.sha,
    url: api(spec, `/contents/${path}`),
  }
}

export const peek = async () => {
  const spec = await open()
  return spec ? ((await meta(spec))?.sha ?? '') : ''
}

export const clash = async () => {
  const sha = await peek()
  return !!sha && sha !== (localStorage.sha ?? '')
}

const unpack = (bytes) => {
  if (bytes[0] === 0x53 && bytes[1] === 0x51) return bytes
  const body = JSON.parse(new TextDecoder().decode(bytes))
  const bin = atob(`${body.content ?? ''}`.replace(/\s/g, ''))
  return Uint8Array.from(bin, (c) => c.charCodeAt(0))
}

export const pull = async () => {
  const spec = await open()
  if (!spec) return reject('remoteNeed')
  const res = await readPath(spec, file, 'application/vnd.github.raw+json')
  if (res.status === 404) return reject('remoteEmpty')
  if (limited(res)) return reject('remoteBusy')
  if (!res.ok) return reject('remoteDenied')
  return unpack(new Uint8Array(await res.arrayBuffer()))
}

const drop = (spec, row) =>
  hit(api(spec, `/contents/${row.path}`), {
    body: JSON.stringify({ message: `backup ${stamp()}`, sha: row.sha }),
    headers: headers(),
    method: 'DELETE',
  })

export const prune = async () => {
  const spec = await open()
  if (!spec) return
  const res = await hit(api(spec, `/contents/${folder}`), { headers: headers() }).catch(() => null)
  if (!res?.ok) return
  const rows = (await res.json()).filter((r) => r.type === 'file' && !slotRe.test(r.name))
  await rows.reduce((p, row) => p.then(() => drop(spec, row)), Promise.resolve())
}
