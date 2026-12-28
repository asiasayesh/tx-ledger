const chunk = 0x8000
const magic = [0x53, 0x51, 0x4c, 0x69, 0x74, 0x65, 0x20, 0x66, 0x6f, 0x72, 0x6d, 0x61, 0x74, 0x20, 0x33, 0]
const b64 = (bytes) => btoa(Array.from({ length: Math.ceil(bytes.length / chunk) }, (_, i) => String.fromCharCode(...bytes.subarray(i * chunk, i * chunk + chunk))).join(''))
const view = (bytes) => (bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes ?? []))
const sound = (bytes) => bytes.length > 16 && magic.every((b, i) => bytes[i] === b)
const box = { ctrl: null, file: null, job: null, on: false }

const put = () => {
  if (!box.file || !box.job || box.on) return
  const job = box.job
  const bytes = view(box.file)
  if (!sound(bytes)) return postMessage({ id: job.id, ok: false, status: 422 })
  box.on = true
  box.ctrl = new AbortController()
  fetch(job.url, {
    body: JSON.stringify({
      branch: job.sha ? undefined : job.branch,
      content: b64(bytes),
      message: job.message,
      sha: job.sha,
    }),
    headers: job.headers,
    method: 'PUT',
    signal: AbortSignal.any([AbortSignal.timeout(30_000), box.ctrl.signal]),
  })
    .then((res) => Promise.resolve(res.ok ? res.json() : null).then((body) => ({ body, res })))
    .then(({ body, res }) => {
      box.on = false
      box.ctrl = null
      if (res.ok) box.file = null
      const limit = res.status === 429 || (res.status === 403 && (res.headers.get('retry-after') || res.headers.get('x-ratelimit-remaining') === '0'))
      postMessage({ id: job.id, limit, ok: res.ok, sha: body?.content?.sha, status: res.status })
      if (box.job !== job) put()
    })
    .catch(() => {
      box.on = false
      box.ctrl = null
      postMessage({ id: job.id, ok: false, status: 0 })
    })
}

const halt = () => {
  box.ctrl?.abort()
  box.file = null
  if (box.job && !box.on) postMessage({ id: box.job.id, ok: false, status: 0 })
  box.job = null
}

const take = (port) =>
  (port.onmessage = ({ data: bytes }) => {
    box.file = bytes
    put()
  })
self.onmessage = ({ data }) => {
  if (data.port) return take(data.port)
  if (data.op === 'halt') return halt()
  box.job = data
  put()
}
