import { t } from '@/i18n.js'

const file = 'db.sqlite'
const json = 'application/vnd.github+json'
const version = '2026-03-10'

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
const b64 = (bytes) => btoa(Array.from({ length: Math.ceil(bytes.length / 0x8000) }, (_, i) => String.fromCharCode(...bytes.subarray(i * 0x8000, i * 0x8000 + 0x8000))).join(''))
const stamp = () => new Date().toISOString().slice(0, 16).replace('T', ' ')
const codeOf = (res, table, miss) => table[res.status] ?? (res.ok ? null : miss)
const fileCode = { 404: 'remoteEmpty' }
const repoCode = { 401: 'remoteDenied', 403: 'remoteDenied' }
const readRepo = async (spec, pat) => {
  const res = await fetch(api(spec), { headers: headers(json, pat) })
  const fault = codeOf(res, repoCode, 'remoteMissing')
  const body = fault ? null : await res.json()
  return { body, fault: fault ?? (body.private ? null : 'remotePublic') }
}
const readFile = (spec, accept, pat) => fetch(api(spec, `/contents/${file}`), { headers: headers(accept, pat) })

export const check = async (raw = (localStorage.repo ?? '').trim(), pat = localStorage.pat ?? '') => {
  const spec = repoOf(raw)
  if (!raw || !pat) return 'remoteNeed'
  if (!spec) return 'remoteBad'
  const { fault } = await readRepo(spec, pat)
  if (fault) return fault
  const found = await readFile(spec, 'application/vnd.github.object+json', pat)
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

const meta = async (spec) => {
  const res = await readFile(spec, 'application/vnd.github.object+json')
  if (res.status === 404) return null
  const fault = codeOf(res, fileCode, 'remoteDenied')
  if (fault) return reject(fault)
  return res.json()
}

const put = (spec, bytes, prev) =>
  fetch(api(spec, `/contents/${file}`), {
    body: JSON.stringify({
      branch: prev ? undefined : spec.branch,
      content: b64(bytes),
      message: `backup ${stamp()}`,
      sha: prev?.sha,
    }),
    headers: headers(),
    method: 'PUT',
  })

const decode = (content) => Uint8Array.from(atob(content.replaceAll(/\s/g, '')), (c) => c.charCodeAt(0))
const blobBytes = async (spec, sha) => {
  const res = await fetch(api(spec, `/git/blobs/${sha}`), { headers: headers() })
  const fault = codeOf(res, fileCode, 'remoteDenied')
  if (fault) return reject(fault)
  return decode((await res.json()).content)
}
export const pull = async () => {
  const spec = await open()
  if (!spec) return null
  const body = await meta(spec)
  if (!body?.size) return reject('remoteEmpty')
  return body.content ? decode(body.content) : blobBytes(spec, body.sha)
}

export const draft = async () => {
  const spec = await open()
  if (!spec) return null
  const prev = await meta(spec)
  return {
    branch: spec.branch,
    headers: headers(),
    message: `backup ${stamp()}`,
    sha: prev?.sha,
    url: api(spec, `/contents/${file}`),
  }
}

export const push = async (bytes) => {
  const spec = await open()
  if (!spec) return false
  const sent = await put(spec, bytes, await meta(spec))
  const res = sent.status === 409 ? await put(spec, bytes, await meta(spec)) : sent
  return res.ok || reject('remoteDenied')
}
