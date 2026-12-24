import { useEffect, useRef } from 'react'
import { store, ticker } from '../lib/store'
import { onLiteChange } from '../lib/lite'
import { onTheme } from '../lib/theme'

/**
 * One light sculpture per chapter, drawn in the same strands of green and gold as the tree in the hero.
 * Each is a small 3D wire model: it draws itself when it comes on screen, turns slowly and leans with the pointer.
 * Lite mode and reduced motion get a single still drawing.
 *
 * A model is { lines, dots, live?, tilt, spin, sway }:
 *   lines  [{ p: [[x,y,z], …], gold, w }]   about one unit in radius
 *   dots   [{ p: [x,y,z], gold, r, label }]
 *   live   (t) => more lines, rebuilt every frame
 *   run    indexes of lines that carry a moving light
 */
const TAU = Math.PI * 2
const calm = () => store.reduced || document.documentElement.classList.contains('is-lite')
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i))
const seeded = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647)

const ring = (r, n = 72, map = (x, y) => [x, y, 0]) => range(n + 1, (i) => map(Math.cos((i / n) * TAU) * r, Math.sin((i / n) * TAU) * r))
const turnX = (a) => ([x, y, z]) => [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)]
const turnY = (a) => ([x, y, z]) => [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)]

const MODELS = {
  /** one node on the left becomes a whole network */
  origin() {
    const rnd = seeded(41)
    const layers = [1, 4, 8, 11, 8, 4].map((n, l) =>
      range(n, (i) => {
        const a = (i / n) * TAU + l * 0.7
        const r = n === 1 ? 0 : 0.26 + n * 0.062
        return [-1.12 + l * 0.44, Math.cos(a) * r, Math.sin(a) * r]
      }),
    )
    const lines = []
    layers.slice(1).forEach((to, l) =>
      to.forEach((b, i) => {
        const from = layers[l]
        const picks = new Set([Math.floor((i / to.length) * from.length), Math.floor(rnd() * from.length)])
        picks.forEach((k) => {
          const a = from[k]
          lines.push({ p: range(9, (j) => {
            const u = j / 8
            const e = u * u * (3 - 2 * u)
            return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e]
          }), gold: rnd() < 0.16 })
        })
      }),
    )
    return { lines, dots: layers.flat().map((p, i) => ({ p, gold: !i || rnd() < 0.14, r: i ? 1 : 2.6 })), run: range(26, () => Math.floor(rnd() * lines.length)), tilt: 0.16, sway: 0.55, spinX: 0.16 }
  },

  /** a brain in neon: folds wandering over two halves, pink at the back and cyan in front */
  neuro() {
    const rnd = seeded(77)
    const lines = []
    const skin = (a, b, s) => {
      const [x, y, z] = [Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)]
      const r = 1 + 0.035 * Math.sin(a * 7 + b * 5)
      return [x * 1.06 * r, (y < 0 ? y * 0.8 : y * 0.5) * r - 0.08, s * (0.05 + Math.abs(z) * 0.62) * r]
    }
    for (const s of [1, -1]) {
      range(62, () => {
        let a = rnd() * Math.PI
        let b = Math.asin(rnd() * 1.7 - 0.85)
        let h = rnd() * TAU
        const bend = rnd() * TAU
        const p = range(22, (i) => {
          h += Math.sin(i * 0.75 + bend) * 0.62
          a = Math.min(Math.PI, Math.max(0, a + (Math.cos(h) * 0.062) / Math.max(0.35, Math.cos(b))))
          b = Math.min(1.35, Math.max(-1.35, b + Math.sin(h) * 0.062))
          return skin(a, b, s)
        })
        lines.push({ p, gold: p[10][0] < 0.05, w: 1.25 })
      })
      lines.push({ p: range(49, (i) => { const t = (i / 48) * TAU; return [Math.cos(t) * 1.06, (Math.sin(t) < 0 ? Math.sin(t) * 0.8 : Math.sin(t) * 0.5) - 0.08, s * 0.05] }), w: 1.6 })
    }
    // the small folded part underneath, and the stem
    range(7, (k) => { const u = -0.8 + k * 0.266; const r = Math.sqrt(1 - u * u); lines.push({ p: ring(1, 32, (x, z) => [-0.56 + x * r * 0.34, 0.44 + u * 0.18, z * r * 0.4]), gold: true }) })
    range(8, (i) => { const t = (i / 8) * TAU; lines.push({ p: range(8, (k) => [-0.16 - k * 0.022 + Math.cos(t) * (0.12 - k * 0.007), 0.36 + k * 0.085, Math.sin(t) * (0.12 - k * 0.007)]), gold: true }) })
    const dots = range(26, (i) => { const l = lines[Math.floor(rnd() * 120)]; return { p: l.p[9], gold: l.gold, r: 1.2 + (i % 3) * 0.6 } })
    return { lines, dots, run: range(20, () => Math.floor(rnd() * 120)), tilt: 0.12, sway: 0.5, tones: ['#4DE3FF', '#FF6BE0', '60,215,255', '255,80,215'] }
  },

  /** an orrery with two worlds on it: the two days */
  schedule() {
    const lines = []
    const add = (r, m, gold, w) => lines.push({ p: ring(r, 96).map(m), gold, w })
    const a = turnX(1.25)
    const b = (p) => turnY(0.9)(turnX(0.62)(p))
    const c = (p) => turnY(-0.8)(turnX(1.9)(p))
    add(1.12, a, false, 1.5); add(1.05, a); add(0.86, b, true, 1.4); add(0.8, b); add(0.58, c); add(0.52, c, true)
    range(60, (i) => {
      const t = (i / 60) * TAU
      const d = i % 5 ? 1.09 : 1.17
      lines.push({ p: [[Math.cos(t) * 1.05, Math.sin(t) * 1.05, 0], [Math.cos(t) * d, Math.sin(t) * d, 0]].map(a), gold: !(i % 15) })
    })
    range(5, (i) => lines.push({ p: ring(0.2, 24).map(turnY((i / 5) * Math.PI)) }))
    return {
      lines, tilt: 0.12, spin: 0.16,
      dots: [{ p: [0, 0, 0], r: 5 }],
      orbit: [{ at: (t) => a([Math.cos(t * 0.32) * 1.08, Math.sin(t * 0.32) * 1.08, 0]), label: '7 JAN', r: 5 }, { at: (t) => b([Math.cos(-t * 0.42 + 2) * 0.83, Math.sin(-t * 0.42 + 2) * 0.83, 0]), label: '8 JAN', gold: true, r: 5 }],
      run: [0, 2, 4],
    }
  },

  /** a gate to walk through: twisted frames running away from you, lights streaming in */
  register() {
    const lines = []
    const frame = (k) => {
      const z = 0.75 - k * 0.2
      const tw = k * 0.13
      return range(7, (i) => [Math.cos((i / 6) * TAU + tw) * 1.02, Math.sin((i / 6) * TAU + tw) * 1.02, z])
    }
    const frames = range(9, frame)
    frames.forEach((f, k) => lines.push({ p: f, gold: k === 0 || k === 5, w: k ? 1 : 2 }))
    range(6, (i) => lines.push({ p: frames.map((f) => f[i]), gold: i % 3 === 0 }))
    lines.push({ p: ring(0.34, 60, (x, y) => [x, y, -0.85]), gold: true }, { p: ring(0.26, 60, (x, y) => [x, y, -0.85]) })
    range(12, (i) => lines.push({ p: [[Math.cos((i / 12) * TAU) * 0.4, Math.sin((i / 12) * TAU) * 0.4, -0.85], [Math.cos((i / 12) * TAU) * 0.62, Math.sin((i / 12) * TAU) * 0.62, -0.85]] }))
    return { lines, dots: [{ p: [0, 0, -0.85], r: 8 }], tilt: 0.1, sway: 0.42, run: range(6, (i) => 9 + i) }
  },

  /** a compass rose: the people who give direction */
  faculty() {
    const lines = []
    range(8, (i) => {
      const long = i % 2 === 0
      const a = (i / 8) * TAU + Math.PI / 2
      const L = long ? 1 : 0.62
      const tip = [Math.cos(a) * L, Math.sin(a) * L, 0]
      const q = (s) => [Math.cos(a + s * 0.39) * 0.25, Math.sin(a + s * 0.39) * 0.25, 0]
      for (const z of [0.2, -0.2]) {
        lines.push({ p: [q(1), tip, q(-1)], gold: i === 0 }, { p: [[0, 0, z], tip], gold: i === 0 }, { p: [q(1), [0, 0, z], q(-1)] })
      }
      if (long) range(4, (k) => { const u = 0.3 + k * 0.17; const m = q(1).map((v, j) => v + (tip[j] - v) * u); lines.push({ p: [m, tip.map((v) => v * (0.25 + u * 0.75))], gold: i === 0 }) })
    })
    lines.push({ p: ring(1.12, 96), w: 1.4 }, { p: ring(1.2, 96), gold: true }, { p: ring(0.72, 72) })
    range(72, (i) => { const a = (i / 72) * TAU; const r = i % 9 ? 1.16 : 1.28; lines.push({ p: [[Math.cos(a) * 1.12, Math.sin(a) * 1.12, 0], [Math.cos(a) * r, Math.sin(a) * r, 0]], gold: !(i % 18) }) })
    lines.push({ p: ring(1.2, 96).map(turnX(1.2)) }, { p: ring(1.2, 96).map(turnY(1.1)), gold: true })
    return { lines, dots: [{ p: [0, 1, 0], gold: true, r: 4 }, { p: [0, 0, 0.2], r: 3 }], tilt: -0.35, sway: 0.7, run: [lines.length - 1, lines.length - 2] }
  },

  /** twelve points, all joined up: one for each member of the crew */
  students() {
    const f = (1 + Math.sqrt(5)) / 2
    const v = []
    for (const a of [-1, 1]) for (const b of [-f, f]) v.push([0, a, b], [a, b, 0], [b, 0, a])
    const V = v.map((p) => p.map((n) => n / Math.hypot(1, f) * 1.08))
    const lines = []
    V.forEach((a, i) => V.slice(i + 1).forEach((b) => {
      const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
      if (d > 1.3) return
      lines.push({ p: [a, b], w: 1.5 })
      // the same edge bulging out to a sphere, and drawn small inside
      lines.push({ p: range(13, (k) => { const p = a.map((n, j) => n + (b[j] - n) * (k / 12)); const l = Math.hypot(...p); return p.map((n) => (n / l) * 1.08) }), gold: true })
      lines.push({ p: [a, b].map((p) => p.map((n) => n * 0.45)) })
    }))
    V.forEach((a) => lines.push({ p: [a.map((n) => n * 0.45), a] }))
    return { lines, dots: V.map((p, i) => ({ p, gold: i % 3 === 0, r: 3.4 })).concat({ p: [0, 0, 0], r: 6 }), tilt: 0.3, spin: 0.2, run: range(18, (i) => i * 3) }
  },

  /** a lens whose iris opens and closes */
  gallery() {
    const lines = []
    range(6, (k) => lines.push({ p: ring(1.1 - Math.abs(k - 2) * 0.03, 80, (x, y) => [x, y, -0.4 + k * 0.16]), gold: k === 5, w: k === 5 ? 2 : 1 }))
    range(40, (i) => { const a = (i / 40) * TAU; lines.push({ p: [[Math.cos(a) * 1.1, Math.sin(a) * 1.1, -0.1], [Math.cos(a) * 1.1, Math.sin(a) * 1.1, 0.2]], gold: !(i % 10) }) })
    lines.push({ p: ring(0.95, 80, (x, y) => [x, y, 0.4]) })
    const live = (t) => {
      const r = 0.36 + Math.sin(t * 0.7) * 0.17
      return range(9, (i) => {
        const a = (i / 9) * TAU + t * 0.1
        const at = (ang, rad) => [Math.cos(ang) * rad, Math.sin(ang) * rad, 0.05]
        return { p: [at(a, 0.95), at(a + 0.95, r), at(a + 0.95 + TAU / 9, r), at(a + TAU / 9, 0.95)], gold: i % 3 === 0 }
      })
    }
    return { lines, live, dots: [{ p: [0, 0, -0.3], r: 7 }], tilt: -0.22, sway: 0.62, run: [5, 0, 2] }
  },

  /** two rings that hold each other */
  sponsors() {
    const torus = (map, gold) => {
      const at = (u, w) => map([(0.62 + Math.cos(w) * 0.17) * Math.cos(u), (0.62 + Math.cos(w) * 0.17) * Math.sin(u), Math.sin(w) * 0.17])
      return [
        ...range(7, (k) => ({ p: range(65, (i) => at((i / 64) * TAU, (k / 7) * TAU + (i / 64) * TAU)), gold })),
        ...range(30, (k) => ({ p: range(13, (i) => at((k / 30) * TAU, (i / 12) * TAU)), gold: gold !== !(k % 6) })),
      ]
    }
    const lines = [...torus(([x, y, z]) => [x - 0.36, y, z], false), ...torus(([x, y, z]) => [x + 0.36, z, y], true)]
    return { lines, dots: [], tilt: 0.42, spin: 0.22, run: [0, 2, 4, 37, 39, 41] }
  },

  /** the coast: rows of waves rolling in under a low sun */
  venue() {
    const live = (t) => range(17, (r) => {
      const z = -1.1 + r * 0.14
      return { p: range(41, (i) => { const x = -1.25 + i * 0.0625; return [x, 0.42 + Math.sin(x * 3.2 + t * 0.9 + r * 0.55) * 0.075 + Math.sin(x * 6.1 - t * 0.7 + r) * 0.03, z] }), gold: r % 6 === 5 }
    })
    const lines = range(9, (k) => { const y = -0.62 + k * 0.105; const w = Math.sqrt(Math.max(0, 0.62 ** 2 - (y + 0.08) ** 2)); return { p: [[-w, y, -1.15], [w, y, -1.15]], gold: true } })
    lines.push({ p: ring(0.62, 80, (x, y) => [x, y - 0.08, -1.15]).filter(([, y]) => y < 0.34), gold: true, w: 1.8 })
    return { lines, live, dots: [], tilt: 0.26, sway: 0.26 }
  },

  /** a knot made of strands: pull the right one and it opens */
  faq() {
    const at = (u, s) => {
      const r = 0.68 + 0.3 * Math.cos(3 * u)
      const c = [r * Math.cos(2 * u), r * Math.sin(2 * u), 0.38 * Math.sin(3 * u)]
      const a = u * 9 + s
      return [c[0] + Math.cos(a) * 0.075 * Math.cos(2 * u), c[1] + Math.cos(a) * 0.075 * Math.sin(2 * u), c[2] + Math.sin(a) * 0.075]
    }
    const lines = range(6, (k) => ({ p: range(241, (i) => at((i / 240) * TAU, (k / 6) * TAU)), gold: k % 3 === 0, w: 1.2 }))
    return { lines, dots: [], tilt: 0.3, spin: 0.22, run: [0, 1, 2, 3, 4, 5] }
  },
}

function glow(rgb) {
  const c = document.createElement('canvas')
  c.width = c.height = 48
  const g = c.getContext('2d')
  const f = g.createRadialGradient(24, 24, 0, 24, 24, 24)
  f.addColorStop(0, 'rgba(255,255,255,1)')
  f.addColorStop(0.25, `rgba(${rgb},0.75)`)
  f.addColorStop(1, `rgba(${rgb},0)`)
  g.fillStyle = f
  g.fillRect(0, 0, 48, 48)
  return c
}

const GREEN = '#4CEC92'
const GOLD = '#F6D48A'
const SHADES = 4

export default function Sculpt({ kind, className = '' }) {
  const ref = useRef(null)

  useEffect(() => {
    const cv = ref.current
    const g = cv.getContext('2d')
    const m = MODELS[kind]()
    const box = { w: 0, h: 0, dpr: 1 }
    const [green, gold, greenGlow, goldGlow] = m.tones || [GREEN, GOLD, '47,224,122', '240,196,104']
    let orbs = [glow(greenGlow), glow(goldGlow)]
    let grown = 0
    let t = 6 // starts somewhere interesting, so the still version does too
    let seen = false
    let done = false // a still drawing only needs painting once
    const lights = (m.run || []).map((l, i) => ({ l, at: (i * 0.37) % 1, v: 0.16 + (i % 5) * 0.045 }))

    const draw = () => {
      const { w, h, dpr } = box
      if (!w) return
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, w, h)
      g.globalCompositeOperation = 'lighter'
      g.lineCap = 'round'
      g.lineJoin = 'round'
      const R = Math.min(w, h) * 0.345
      const still = calm()
      const ay = (m.spin ? t * m.spin : Math.sin(t * 0.32) * (m.sway || 0.4)) + (still ? 0 : store.ptr.sx * 0.35)
      const ax = m.tilt + Math.sin(t * 0.24) * 0.07 + (still ? 0 : store.ptr.sy * 0.22)
      const az = m.spinX ? Math.sin(t * m.spinX) * 0.12 : 0
      const [cy, sy, cx, sx, cz, sz] = [Math.cos(ay), Math.sin(ay), Math.cos(ax), Math.sin(ax), Math.cos(az), Math.sin(az)]
      const project = ([x, y, z]) => {
        ;[x, y] = [x * cz - y * sz, x * sz + y * cz]
        const x1 = x * cy + z * sy
        const z1 = -x * sy + z * cy
        const y1 = y * cx - z1 * sx
        const z2 = y * sx + z1 * cx
        const k = 3.6 / (3.6 - z2)
        return [w / 2 + x1 * R * k, h / 2 + y1 * R * k, z2, k]
      }

      const all = m.live ? m.lines.concat(m.live(t)) : m.lines
      // lines of the same colour and depth share one path: a few strokes a frame however rich the model is
      const bins = new Map()
      const flat = all.map((l, i) => {
        const q = l.p.map(project)
        const own = Math.min(1, Math.max(0, grown * 1.7 - (i / all.length) * 0.7))
        const n = own * (q.length - 1)
        if (n <= 0) return q
        let zed = 0
        for (const p of q) zed += p[2]
        const shade = Math.min(SHADES - 1, Math.max(0, Math.floor(((zed / q.length + 1.1) / 2.2) * SHADES)))
        const key = `${l.gold ? 1 : 0}|${shade}|${l.w || 1}`
        let path = bins.get(key)
        if (!path) bins.set(key, (path = new Path2D()))
        path.moveTo(q[0][0], q[0][1])
        const whole = Math.floor(n)
        for (let k = 1; k <= whole; k++) path.lineTo(q[k][0], q[k][1])
        if (whole < q.length - 1) {
          const [a, b, u] = [q[whole], q[whole + 1], n - whole]
          path.lineTo(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u)
        }
        return q
      })
      for (const [key, path] of bins) {
        const [warm, shade, wide] = key.split('|').map(Number)
        const near = (shade + 1) / SHADES
        g.strokeStyle = warm ? gold : green
        g.globalAlpha = 0.05 + near * 0.09
        g.lineWidth = 5 * wide
        g.stroke(path)
        g.globalAlpha = 0.16 + near * 0.62
        g.lineWidth = (0.6 + near * 0.6) * wide
        g.stroke(path)
      }

      const spot = ([x, y, , k], r, gold, a) => {
        const s = r * 3.1 * k * (R / 190)
        g.globalAlpha = a
        g.drawImage(orbs[gold ? 1 : 0], x - s, y - s, s * 2, s * 2)
      }
      const show = Math.max(0, grown * 2 - 1)
      for (const d of m.dots) spot(project(d.p), d.r, d.gold, show * 0.95)
      if (!still) for (const l of lights) {
        const q = flat[l.l]
        const f = l.at * (q.length - 1)
        const i = Math.min(q.length - 2, Math.floor(f))
        spot(q[i].map((n, k) => n + (q[i + 1][k] - n) * (f - i)), 1.7, all[l.l].gold, show)
      }
      for (const o of m.orbit || []) {
        const p = project(o.at(t))
        spot(p, o.r, o.gold, show)
        g.globalCompositeOperation = 'source-over'
        g.globalAlpha = show * 0.95
        g.fillStyle = o.gold ? GOLD : '#E5FFF0'
        g.font = `600 ${Math.max(10, R * 0.062)}px "JetBrains Mono Variable", monospace`
        g.fillText(o.label, p[0] + R * 0.09, p[1] - R * 0.06)
        g.globalCompositeOperation = 'lighter'
      }
      g.globalAlpha = 1
    }

    const fit = () => {
      box.dpr = Math.min(window.devicePixelRatio || 1, 1.75)
      box.w = cv.clientWidth
      box.h = cv.clientHeight
      cv.width = box.w * box.dpr
      cv.height = box.h * box.dpr
      done = false
      if (calm()) grown = 1
      draw()
    }
    const ro = new ResizeObserver(fit)
    ro.observe(cv)
    const io = new IntersectionObserver(([e]) => (seen = e.isIntersecting), { rootMargin: '40px' })
    io.observe(cv)
    const again = () => { done = false }
    const offTheme = onTheme(() => { orbs = [glow(greenGlow), glow(goldGlow)]; again() })
    const offLite = onLiteChange(again)
    const stop = ticker.add((dt) => {
      if (!seen) return
      if (calm()) {
        if (done) return
        grown = 1
        done = true
        return draw()
      }
      dt = Math.min(0.05, Math.max(0, dt))
      t += dt
      grown = Math.min(1, grown + dt / 2.4)
      for (const l of lights) l.at = (l.at + dt * l.v) % 1
      draw()
    })
    return () => { stop(); ro.disconnect(); io.disconnect(); offTheme(); offLite() }
  }, [kind])

  return <canvas ref={ref} className={`sculpt sculpt--${kind} ${className}`} aria-hidden="true" />
}
