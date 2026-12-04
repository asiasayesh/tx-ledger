const sheet = new CSSStyleSheet()
sheet.replaceSync(`:host {
  display: block;
  box-sizing: border-box;
  width: 0.85em;
  aspect-ratio: 1;
  border: 2px solid color-mix(in oklch, currentColor 28%, transparent);
  border-block-start-color: currentColor;
  border-radius: 50%;
  animation: turn 0.7s linear infinite;
  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
}
@keyframes turn {
  to {
    rotate: 1turn;
  }
}`)

customElements.define(
  'x-spin',
  class extends HTMLElement {
    constructor() {
      super()
      this.attachShadow({ mode: 'open' }).adoptedStyleSheets = [sheet]
    }
    connectedCallback() {
      this.ariaHidden = 'true'
    }
  },
)

const control = (el) => (el.matches('button') ? el : el.querySelector(':scope > input'))
const prior = new WeakMap()

const lock = {
  false: (node) => {
    node.disabled = prior.get(node) ?? false
    prior.delete(node)
  },
  true: (node) => {
    prior.set(node, node.disabled)
    node.disabled = true
  },
}
export const hold = (el, on, node = control(el)) => {
  el.querySelector('x-spin').hidden = !on
  el.ariaBusy = on ? 'true' : null
  if (node) lock[on](node)
}

export const busy = (el, job) => {
  hold(el, true)
  return Promise.try(job).finally(() => hold(el, false))
}

export const spun = (el, job, fail) => (localStorage.remote === 'on' ? busy(el, job) : Promise.try(job)).catch(fail)
