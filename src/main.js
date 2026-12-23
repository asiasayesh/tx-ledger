import '@/tokens.css'
import '@/print.css'
import App from '@/App.svelte'
import { mount } from 'svelte'

mount(App, { target: document.querySelector('#app') })
navigator.storage.persist()

if (import.meta.env.PROD) {
  const had = !!navigator.serviceWorker?.controller
  const sw = navigator.serviceWorker
  sw?.addEventListener('controllerchange', () => had && location.reload(), { once: true })
  sw?.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL, updateViaCache: 'none' })?.catch(() => {})
}
