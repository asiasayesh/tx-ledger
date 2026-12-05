const chunk = 0x8000
const b64 = (bytes) => btoa(Array.from({ length: Math.ceil(bytes.length / chunk) }, (_, i) => String.fromCharCode(...bytes.subarray(i * chunk, i * chunk + chunk))).join(''))
const box = { file: null, job: null, on: false }

const put = () => {
  if (!box.file || !box.job || box.on) return
  const job = box.job
  box.on = true
  fetch(job.url, {
    body: JSON.stringify({
      branch: job.sha ? undefined : job.branch,
      content: b64(box.file),
      message: job.message,
      sha: job.sha,
    }),
    headers: job.headers,
    method: 'PUT',
  })
    .then((res) => {
      box.on = false
      if (res.ok) box.file = null
      postMessage({ id: job.id, ok: res.ok, status: res.status })
      if (box.job !== job) put()
    })
    .catch(() => {
      box.on = false
      postMessage({ id: job.id, ok: false, status: 0 })
    })
}

const take = (port) =>
  (port.onmessage = ({ data: bytes }) => {
    box.file = bytes
    put()
  })
self.onmessage = ({ data }) => {
  if (data.port) return take(data.port)
  box.job = data
  put()
}
