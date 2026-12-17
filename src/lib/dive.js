import { categories, events } from '../config/festData'
import { travel } from './warp'
import { isLite } from './lite'
import { store } from './store'

/** No flythrough or smooth scrolling for reduced motion or Lite mode: just jump. */
const calm = () => isLite() || window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Every event in dive order: category by category, in the order written in festData.js. */
export const diveOrder = categories.flatMap((c, ci) =>
  events.filter((e) => e.category === c.id).map((e, j, arr) => ({ ...e, cat: ci, catLabel: c.label, nth: j + 1, of: arr.length })),
)
export const catStart = categories.map((c) => diveOrder.findIndex((e) => e.category === c.id))

/** scroll position at which stop k is fully "arrived" (holding). */
export function stopY(k) {
  const el = document.getElementById('dive')
  if (!el) return 0
  const top = el.getBoundingClientRect().top + window.scrollY
  const track = Math.max(1, el.offsetHeight - window.innerHeight)
  return top + (k / Math.max(1, diveOrder.length - 1)) * track
}

export function goToStop(k) {
  const reduced = calm()
  window.scrollTo({ top: stopY(Math.max(0, Math.min(diveOrder.length - 1, k))), behavior: reduced ? 'auto' : 'smooth' })
}

/** Fly into stop k. `origin` is the tapped node on screen, in client px. */
function cross(k, label, origin) {
  const reduced = calm()
  if (reduced) return goToStop(k)
  travel({ label, origin, onPeak: () => window.scrollTo({ top: stopY(k), behavior: 'instant' }) })
}

/** Fly back out to the Neural Index graph (the observatory), centred on screen. */
export function backToIndex() {
  const g = document.querySelector('#events .ncore')
  if (!g) return window.scrollTo({ top: 0, behavior: 'smooth' })
  const r = g.getBoundingClientRect()
  const y = Math.max(0, r.top + window.scrollY - Math.max(84, (window.innerHeight - r.height) / 2))
  const reduced = calm()
  if (reduced) return window.scrollTo({ top: y, behavior: 'auto' })
  store.warpTone = 'prime'
  travel({ onPeak: () => window.scrollTo({ top: y, behavior: 'instant' }) })
}

export function diveIntoCategory(catId, origin) {
  const ci = categories.findIndex((c) => c.id === catId)
  if (ci < 0 || catStart[ci] < 0) return
  cross(catStart[ci], categories[ci].label, origin)
}

export function diveToEvent(eventId, origin) {
  const k = diveOrder.findIndex((e) => e.id === eventId)
  if (k < 0) return
  cross(k, diveOrder[k].name, origin)
}
