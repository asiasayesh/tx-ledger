import { t } from '@/i18n.js'

const file = 'db.sqlite'
const json = 'application/vnd.github+json'
const version = '2026-03-10'

const repoOf = (raw = localStorage.repo ?? '') => {
  const m = raw.trim().match(/^(?:https?:\/\/github\.com\/)?([^/\s]+)\/([^/\s#?]+?)(?:\.git)?\/?$/)
  return m && { owner: m[1], repo: m[2] }
}

const online = () => localStorage.remote === 'on'
const headers = (accept = json) => ({
  Accept: accept,
  Authorization: `Bearer ${localStorage.pat ?? ''}`,
  'Content-Type': 'application/json',
  'X-GitHub-Api-Version': version,
})
const api = (spec, suffix = '') => `https://api.github.com/repos/${spec.owner}/${spec.repo}${suffix}`
const reject = (code) => Promise.reject(new Error(t[code] ?? code))
const b64 = (bytes) => btoa(Array.from({ length: Math.ceil(bytes.length / 0x8000) }, (_, i) => String.fromCharCode(...bytes.subarray(i * 0x8000, i * 0x8000 + 0x8000))).join(''))
const stamp = () => new Date().toISOString().slice(0, 16).replace('T', ' ')

export const check = async () => {
  const raw = (localStorage.repo ?? '').trim()
  const spec = repoOf()
  if (!raw || !localStorage.pat) return 'remoteNeed'
  if (!spec) return 'remoteBad'
  const res = await fetch(api(spec), { headers: headers() })
  if (res.status === 401 || res.status === 403) return 'remoteDenied'
  if (!res.ok) return 'remoteMissing'
  const body = await res.json()
  if (!body.private) return 'remotePublic'
  const found = await fetch(api(spec, `/contents/${file}`), {
    headers: headers('application/vnd.github.object+json'),
  })
  if (found.status === 404) return 'remoteEmpty'
  if (!found.ok) return 'remoteDenied'
  return 'remoteOk'
}

const open = async () => {
  if (!online()) return null
  const spec = repoOf()
  if (!spec || !localStorage.pat) return reject('remoteNeed')
  const res = await fetch(api(spec), { headers: headers() })
  if (res.status === 401 || res.status === 403) return reject('remoteDenied')
  if (!res.ok) return reject('remoteMissing')
  const body = await res.json()
  if (!body.private) return reject('remotePublic')
  return { branch: body.default_branch, owner: spec.owner, repo: spec.repo }
}

const meta = async (spec) => {
  const res = await fetch(api(spec, `/contents/${file}`), {
    headers: headers('application/vnd.github.object+json'),
  })
  if (res.status === 404) return null
  if (!res.ok) return reject('remoteDenied')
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

export const pull = async () => {
  const spec = await open()
  if (!spec) return null
  const res = await fetch(api(spec, `/contents/${file}`), {
    headers: headers('application/vnd.github.raw+json'),
  })
  if (res.status === 404) return reject('remoteEmpty')
  if (!res.ok) return reject('remoteDenied')
  return new Uint8Array(await res.arrayBuffer())
}

export const push = async (bytes) => {
  const spec = await open()
  if (!spec) return false
  const res = await put(spec, bytes, await meta(spec))
  if (res.status !== 409) return res.ok || reject('remoteDenied')
  const retry = await put(spec, bytes, await meta(spec))
  return retry.ok || reject('remoteDenied')
}
