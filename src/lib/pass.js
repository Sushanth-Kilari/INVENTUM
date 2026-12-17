import { useSyncExternalStore } from 'react'

/** "My Signal Pass": the events a student picks. Lives only in this browser (localStorage). */
const KEY = 'inventum:pass'
const blank = () => ({ ids: [], name: '' })
function load() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY))
    return v && Array.isArray(v.ids) ? { ids: v.ids, name: v.name || '' } : blank()
  } catch {
    return blank()
  }
}
let state = typeof localStorage !== 'undefined' ? load() : blank()
const subs = new Set()
function commit(next) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {}
  subs.forEach((f) => f())
}

export const pass = {
  toggle: (id) => commit({ ...state, ids: state.ids.includes(id) ? state.ids.filter((x) => x !== id) : [...state.ids, id] }),
  setName: (name) => commit({ ...state, name }),
  clear: () => commit({ ...state, ids: [] }),
}

export const usePass = () =>
  useSyncExternalStore(
    (cb) => {
      subs.add(cb)
      return () => subs.delete(cb)
    },
    () => state,
  )

/** pairs of chosen events whose configured start/end overlap (only when both have ISO times) */
export function findClashes(chosen) {
  const out = []
  const t = (v) => (v ? new Date(v).getTime() : NaN)
  for (let i = 0; i < chosen.length; i++)
    for (let j = i + 1; j < chosen.length; j++) {
      const a = chosen[i]
      const b = chosen[j]
      const [as, ae, bs, be] = [t(a.start), t(a.end), t(b.start), t(b.end)]
      if ([as, ae, bs, be].some(Number.isNaN)) continue
      if (as < be && bs < ae) out.push([a, b])
    }
  return out
}
