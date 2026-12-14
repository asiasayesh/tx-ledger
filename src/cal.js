import { lang, t } from '@/i18n.js'

const cells = (p) => [...Array.from({ length: sinceSat(p) }, () => ''), ...Array.from({ length: p.daysInMonth }, (_, i) => p.with({ day: i + 1 }))]
const civil = (p) => p.toString({ calendarName: 'never' })
const face = (day) => format(day, { day: '2-digit', month: '2-digit', year: 'numeric' })
const format = (day, opts) => new Intl.DateTimeFormat(t.locale, opts).format(new Date(`${day}T00:00:00`))
const mark = (p, value, day = civil(p), now = civil(today())) =>
  `<button type="button" data-day="${day}"${day === value ? ' aria-current="date"' : ''}${day === now ? ' data-today' : ''}>${format(day, { day: 'numeric' })}</button>`
const modes = {
  en: { blank: 'dd/mm/yyyy', field: 0, hide: 'true', name: false, pop: false, tab: -1, type: 'date' },
  fa: { blank: 'yyyy/mm/dd', field: -1, hide: null, name: true, pop: true, tab: 0, type: 'hidden' },
}
const persian = (day) => Temporal.PlainDate.from(day).withCalendar('persian')
const saturday = (now = Temporal.Now.plainDateISO()) => now.subtract({ days: sinceSat(now) })
const sheet = new CSSStyleSheet()
const sinceSat = (p) => (p.dayOfWeek + 1) % 7
const steps = {
  clear: (cal) => cal.set(''),
  day: (cal, btn) => cal.set(btn.dataset.day),
  move: (cal, btn) => {
    cal.cursor = cal.cursor.with({ day: 1 }).add({ months: +btn.dataset.move })
    cal.grid.innerHTML = view(cal.cursor, cal.field.value)
  },
}
const title = (p) => format(civil(p), { month: 'long', year: 'numeric' })
const today = () => Temporal.Now.plainDateISO().withCalendar('persian')
const view = (p, value, sat = saturday()) =>
  [
    `<header><button type="button" data-move="-1" aria-label="ماه قبل">›</button><b>${title(p)}</b><button type="button" data-move="1" aria-label="ماه بعد">‹</button></header>`,
    `<div class="week">${Array.from({ length: 7 }, (_, i) => `<span>${format(civil(sat.add({ days: i })), { weekday: 'narrow' })}</span>`).join('')}</div>`,
    `<div class="days">${cells(p)
      .map((d) => (d ? mark(d, value) : '<span></span>'))
      .join('')}</div>`,
    value ? '<button type="button" class="clear" data-clear aria-label="پاک">×</button>' : '',
  ].join('')

sheet.replaceSync(`:host {
  display: block;
  min-width: 0;
  position: relative;
}
:host(:not([data-fa])) .face {
  pointer-events: none;
}
:host(:focus-within) .face {
  border-color: var(--accent);
}
::slotted(input) {
  position: absolute;
  inset: 0;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}
.face {
  width: 100%;
  box-sizing: border-box;
  height: var(--h);
  padding-inline: 10px;
  border: 1px solid var(--edge);
  border-radius: var(--r-sm);
  background: var(--bg);
  color: var(--ink);
  font: inherit;
  font-variant-numeric: tabular-nums;
  text-align: start;
  cursor: pointer;
  &[data-empty] {
    color: var(--muted);
  }
  &:focus-visible {
    border-color: var(--accent);
    outline-offset: 1px;
  }
}
[popover] {
  inset: unset;
  margin: 0;
  border: 1px solid var(--edge);
  border-radius: var(--r);
  background: var(--surface);
  color: var(--ink);
  font-weight: 400;
  padding: 8px;
  box-shadow: var(--shadow);
  position-area: block-end span-inline-end;
  position-try-fallbacks: flip-inline, flip-block;
  & header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    & b {
      font-weight: 700;
    }
  }
  & :is(header button, .clear) {
    width: 2.25rem;
    height: 2.25rem;
  }
  & :is(header button, .days button, .clear) {
    border: 0;
    border-radius: var(--r-sm);
    background: transparent;
    color: inherit;
    font: inherit;
    cursor: pointer;
    &:hover {
      background: var(--accent-soft);
    }
    &:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 1px;
    }
  }
  & .week {
    color: var(--muted);
  }
  & :is(.week, .days) {
    display: grid;
    grid-template-columns: repeat(7, 2.25rem);
  }
  & :is(.week span, .days button, .days span) {
    display: grid;
    place-items: center;
    width: 2.25rem;
    height: 2.25rem;
  }
  & .days button[data-today]:not([aria-current='date']) {
    box-shadow: inset 0 0 0 1px var(--accent);
  }
  & .days button[aria-current='date'] {
    background: var(--accent);
    color: var(--on-accent);
  }
  & .clear {
    display: block;
    margin-inline-start: auto;
    color: var(--muted);
  }
}`)

customElements.define(
  'x-cal',
  class extends HTMLElement {
    constructor() {
      super()
      const root = this.attachShadow({ mode: 'open' })
      root.adoptedStyleSheets = [sheet]
      root.innerHTML = `<slot></slot><button type="button" class="face"></button><div popover></div>`
    }
    act(btn) {
      const key = btn && ['clear', 'day', 'move'].find((k) => k in btn.dataset)
      steps[key]?.(this, btn)
    }
    bind() {
      const name = `--${this.field.name}`
      this.face.style.setProperty('anchor-name', name)
      this.grid.style.setProperty('position-anchor', name)
      this.obs = new MutationObserver(() => this.paint())
      this.closest('label')?.addEventListener('click', (e) => {
        if (lang() === 'fa') return e.target.closest('x-cal') || this.face.click()
        e.preventDefault()
        try {
          this.field.showPicker()
        } catch {}
      })
      this.grid.addEventListener('beforetoggle', (e) => e.newState === 'open' && this.open())
      this.grid.addEventListener('click', (e) => this.act(e.target.closest('button')))
      this.field.addEventListener('input', () => this.paint())
      return true
    }
    connectedCallback() {
      this.field ??= this.querySelector('input')
      this.face ??= this.shadowRoot.querySelector('.face')
      this.grid ??= this.shadowRoot.querySelector('[popover]')
      this.seen ||= this.bind()
      this.obs.observe(document.documentElement, { attributeFilter: ['lang'], attributes: true })
      this.paint()
    }
    disconnectedCallback() {
      this.obs?.disconnect()
    }
    open() {
      const day = this.field.value
      this.cursor = (day ? persian(day) : today()).with({ day: 1 })
      this.grid.innerHTML = view(this.cursor, day)
    }
    paint() {
      const mode = modes[lang()]
      const value = this.field.value
      const shown = value ? face(value) : mode.blank
      const cap = this.closest('label')?.querySelector('span')?.textContent
      if (this.field.type !== mode.type) this.field.type = mode.type
      this.field.value = value
      this.field.tabIndex = mode.field
      this.toggleAttribute('data-fa', mode.pop)
      this.face.tabIndex = mode.tab
      this.face.ariaHidden = mode.hide
      this.face.popoverTargetElement = mode.pop ? this.grid : null
      this.face.textContent = shown
      this.face.toggleAttribute('data-empty', !value)
      this.face.ariaLabel = mode.name ? [cap, shown].filter(Boolean).join(' ') : null
      if (!mode.pop) this.grid.hidePopover()
    }
    set(day) {
      this.field.value = day
      this.field.dispatchEvent(new Event('input', { bubbles: true }))
      this.grid.hidePopover()
    }
  },
)
