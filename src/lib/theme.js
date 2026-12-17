import { useSyncExternalStore } from 'react'
import { witchTint } from './hue'

/**
 * Two looks for the same site: "doom" (green, the default) and "witch" (Scarlet Witch red).
 * CSS colours are swapped by a generated stylesheet keyed on html[data-theme="witch"] (see vite.config.js);
 * everything drawn in a canvas goes through the patch below; the 3D network reads the theme itself.
 */
const KEY = 'inventum-theme'
const FACE = { doom: '#0C1712', witch: '#17090C' }
const listeners = new Set()

const read = () => {
  try {
    const q = new URLSearchParams(window.location.search).get('theme')
    if (q === 'witch' || q === 'doom') {
      localStorage.setItem(KEY, q)
      return q
    }
    return localStorage.getItem(KEY) === 'witch' ? 'witch' : 'doom'
  } catch {
    return 'doom'
  }
}

let current = typeof window === 'undefined' ? 'doom' : read()

const apply = () => {
  const root = document.documentElement
  root.dataset.theme = current
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', FACE[current])
}
if (typeof document !== 'undefined') apply()

export const getTheme = () => current
export const isWitch = () => current === 'witch'

export function setTheme(next) {
  if (next === current) return
  current = next
  try {
    localStorage.setItem(KEY, next)
  } catch {
    /* private mode: the choice just won't be remembered */
  }
  apply()
  listeners.forEach((cb) => cb(next))
}

export const onTheme = (cb) => {
  listeners.add(cb)
  return () => listeners.delete(cb)
}
const subscribe = (cb) => onTheme(cb)
export const useTheme = () => useSyncExternalStore(subscribe, getTheme, () => 'doom')

const memo = new Map()
/** a colour (or a string holding colours) as the current theme wants it */
export function tint(str) {
  if (current !== 'witch') return str
  let out = memo.get(str)
  if (out === undefined) {
    if (memo.size > 3000) memo.clear()
    out = witchTint(str)
    memo.set(str, out)
  }
  return out
}

/** "#rrggbb" -> [0..1, 0..1, 0..1] in the current theme, for shaders */
export function tintVec(hex) {
  const v = tint(hex)
  return [parseInt(v.slice(1, 3), 16) / 255, parseInt(v.slice(3, 5), 16) / 255, parseInt(v.slice(5, 7), 16) / 255]
}

// Every canvas colour in the site passes through here, so no drawing code has to know about themes.
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.__themed) {
  const proto = CanvasRenderingContext2D.prototype
  for (const prop of ['fillStyle', 'strokeStyle', 'shadowColor']) {
    const d = Object.getOwnPropertyDescriptor(proto, prop)
    Object.defineProperty(proto, prop, {
      configurable: true,
      enumerable: d.enumerable,
      get: d.get,
      set(v) {
        d.set.call(this, current === 'witch' && typeof v === 'string' ? tint(v) : v)
      },
    })
  }
  const stop = CanvasGradient.prototype.addColorStop
  CanvasGradient.prototype.addColorStop = function (at, colour) {
    return stop.call(this, at, current === 'witch' && typeof colour === 'string' ? tint(colour) : colour)
  }
  proto.__themed = true
}
