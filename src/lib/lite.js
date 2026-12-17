/**
 * Lite mode: a still background instead of the live 3D network, and no heavy effects.
 *
 * Order of precedence:
 *   1. `?lite=1` or `?lite=0` in the address (also remembered)
 *   2. the visitor's saved choice (the Lite button in the top bar)
 *   3. automatic: ON for data-saver connections and phones reporting 2 GB of memory or less
 */
const KEY = 'inventum-lite'

const read = () => {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}
const write = (v) => {
  try {
    localStorage.setItem(KEY, v)
  } catch {
    /* private mode: the choice just won't be remembered */
  }
}

function detect() {
  if (typeof window === 'undefined') return false
  const q = new URLSearchParams(window.location.search).get('lite')
  if (q === '1' || q === '0') {
    write(q)
    return q === '1'
  }
  const saved = read()
  if (saved === '1' || saved === '0') return saved === '1'
  const conn = navigator.connection
  if (conn && conn.saveData) return true
  return typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 2
}

// one shared copy, even if this file is reloaded while developing (two copies would stop the button from reaching the page)
const st = (globalThis.__inventumLite ??= { on: detect(), listeners: new Set() })
const apply = () => document.documentElement.classList.toggle('is-lite', st.on)
if (typeof document !== 'undefined') apply()

export const isLite = () => st.on
export function onLiteChange(fn) {
  st.listeners.add(fn)
  return () => st.listeners.delete(fn)
}
export function setLite(next) {
  st.on = !!next
  write(st.on ? '1' : '0')
  apply()
  st.listeners.forEach((f) => f(st.on))
}
