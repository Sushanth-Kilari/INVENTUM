import { chapters } from '../config/festData'

/**
 * Shared, framework-free state + the ONE requestAnimationFrame loop.
 * React reads it imperatively (refs), the WebGL scene reads it every frame.
 * Keeping it out of React state means scrolling never re-renders components.
 */

export const store = {
  /** raw chapter coordinate: 0 = hero … 9 = footer, fractional inside a chapter */
  c: 0,
  /** smoothed chapter coordinate (what the camera / rail use) */
  sc: 0,
  /** pointer in NDC (-1..1) and whether a real pointer is active */
  ptr: { x: 0, y: 0, sx: 0, sy: 0, on: 0, px: 0, py: 0 },
  /** last click/tap ripple (NDC) and a counter so the scene notices new ones */
  ripple: { x: 0, y: 0, n: 0 },
  /** which event category is active in the Neural Index (for scene accents) */
  category: null,
  /** the dive: on = 0..1 how deep we are, s = eased stop position, cat = category index (-1 none) */
  dive: { on: 0, s: 0, cat: -1 },
  /** smoothed scroll velocity in px/s (signed) */
  vel: 0,
  /** 0..1 while the tap-to-travel flight is on: widens the lens and speeds the signal */
  warp: 0,
  /** which god lends the flight its colour: 'prime' (blue) or 'alt' (emerald) */
  warpTone: 'prime',
  reduced:
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  fine:
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(pointer: fine)').matches
      : true,
}

export function pulse(x = 0, y = 0) {
  store.ripple.x = x
  store.ripple.y = y
  store.ripple.n++
}

/* ───────── chapter coordinate from the real DOM ───────── */

let tops = []
let measuredAt = 0

function measure() {
  tops = chapters.map(({ id }) => {
    const el = document.getElementById(id)
    return el ? el.getBoundingClientRect().top + window.scrollY : 0
  })
  measuredAt = performance.now()
}

function computeC() {
  if (!tops.length || performance.now() - measuredAt > 1500) measure()
  const vh = window.innerHeight
  const y = window.scrollY
  // look slightly ahead of the viewport top so the camera arrives with the section
  const probe = y + vh * 0.35 * Math.min(1, y / (vh * 0.5))
  let i = 0
  for (let k = 0; k < tops.length; k++) if (probe >= tops[k] - 1) i = k
  const end = i + 1 < tops.length ? tops[i + 1] : document.documentElement.scrollHeight
  const span = Math.max(1, end - tops[i])
  return Math.min(chapters.length - 1, i + Math.min(1, Math.max(0, (probe - tops[i]) / span)))
}

/* ───────── ticker ───────── */

const subs = new Set()
let raf = 0
let last = 0
let lastY = 0

export const ticker = {
  add(fn) {
    subs.add(fn)
    start()
    return () => {
      subs.delete(fn)
      if (!subs.size) stop()
    }
  },
}

function loop(now) {
  // the first frame's timestamp can be a shade earlier than the clock we started from, so never go backwards
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000 || 0.016))
  last = now
  store.c = computeC()
  const y = window.scrollY
  store.vel += ((y - lastY) / Math.max(dt, 0.001) - store.vel) * (1 - Math.exp(-dt * 7))
  lastY = y
  // damped chapter coordinate + damped pointer
  const k = 1 - Math.exp(-dt * (store.reduced ? 30 : 5))
  store.sc += (store.c - store.sc) * k
  const kp = 1 - Math.exp(-dt * 6)
  store.ptr.sx += (store.ptr.x - store.ptr.sx) * kp
  store.ptr.sy += (store.ptr.y - store.ptr.sy) * kp
  // one broken effect must never freeze the others
  subs.forEach((fn) => {
    try {
      fn(dt, now / 1000)
    } catch (e) {
      console.error(e)
      subs.delete(fn)
    }
  })
  raf = requestAnimationFrame(loop)
}

function start() {
  if (raf || typeof document === 'undefined' || document.hidden) return
  last = performance.now()
  raf = requestAnimationFrame(loop)
}
function stop() {
  cancelAnimationFrame(raf)
  raf = 0
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop()
    else if (subs.size) start()
  })
  window.addEventListener('resize', () => (measuredAt = 0), { passive: true })
  window.addEventListener('load', () => (measuredAt = 0))

  const setPtr = (e, on) => {
    store.ptr.x = (e.clientX / window.innerWidth) * 2 - 1
    store.ptr.y = -((e.clientY / window.innerHeight) * 2 - 1)
    store.ptr.px = e.clientX
    store.ptr.py = e.clientY
    store.ptr.on = on
  }
  window.addEventListener('pointermove', (e) => setPtr(e, e.pointerType === 'mouse' ? 1 : 0.8), { passive: true })
  window.addEventListener('pointerdown', (e) => setPtr(e, 1), { passive: true })
  window.addEventListener(
    'pointerup',
    (e) => {
      if (e.pointerType !== 'mouse') store.ptr.on = 0
    },
    { passive: true },
  )
  document.documentElement.addEventListener('pointerleave', () => (store.ptr.on = 0))
}
