import { tint, useTheme } from '../lib/theme'
import { useEffect, useRef, useState } from 'react'
import { categories, events } from '../config/festData'
import { store, ticker } from '../lib/store'
import { playTick } from '../lib/sound'

const COLORS = { ai: '#FFD23F', ml: '#2FE07A', code: '#C4D8D0', tech: '#E5884A', work: '#86FFE0', paper: '#C8F25A', fun: '#F3CBA8' }
const TAU = Math.PI * 2
const N = categories.length
const FRONT = Math.PI / 2
const calm = () => store.reduced || document.documentElement.classList.contains('is-lite')
const wrap = (a) => ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI

const IRON = '#9FB8AC'

/** a jagged bolt from a to b; `seed` changes a dozen times a second so it crackles without flickering wildly */
function bolt(g, ax, ay, bx, by, seed, jag) {
  const dx = bx - ax
  const dy = by - ay
  const len = Math.hypot(dx, dy) || 1
  g.beginPath()
  g.moveTo(ax, ay)
  for (let i = 1; i < 9; i++) {
    const n = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453
    const off = (n - Math.floor(n) - 0.5) * jag * Math.sin((i / 9) * Math.PI)
    g.lineTo(ax + (dx * i) / 9 - (dy / len) * off, ay + (dy * i) / 9 + (dx / len) * off)
  }
  g.lineTo(bx, by)
  g.stroke()
}

/** three forged rings turning round each other: tilt, turning speed and size */
const GYRO = [[1.25, 1, 1.18], [0.5, -0.7, 0.98], [1.95, 0.45, 0.8]]

/**
 * The event map: the Doom Core, with the event categories in orbit round it as powers that feed it. Spin it, tap a
 * power to bring it forward and see its events, or let the core pick one for you.
 */
export default function NeuralCore({ cat, onPick, onEvent, onAll, innerRef }) {
  useTheme() // category colours follow the theme
  const canvas = useRef(null)
  const nodes = useRef([])
  const [rolling, setRolling] = useState(false)
  const S = useRef({ orbit: FRONT - 0.3, spin: 0.5, vel: 0, t: 0, drag: null, moved: 0, hover: -1, sel: -1, boost: 0, rings: [], dirty: true, w: 0, h: 0 })
  const sel = categories.findIndex((c) => c.id === cat)
  const timer = useRef(0)

  useEffect(() => {
    const s = S.current
    s.sel = sel
    s.vel = 0
    if (sel >= 0) {
      s.boost = 1
      if (calm()) s.orbit = FRONT - (sel / N) * TAU
    }
    s.dirty = true
  }, [sel])
  useEffect(() => () => clearTimeout(timer.current), [])

  useEffect(() => {
    const s = S.current
    const cv = canvas.current
    const g = cv.getContext('2d')
    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75)
      s.w = cv.clientWidth
      s.h = cv.clientHeight
      cv.width = s.w * dpr
      cv.height = s.h * dpr
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      s.dirty = true
    }
    const ro = window.ResizeObserver ? new ResizeObserver(fit) : null
    ro?.observe(cv)
    fit()

    const draw = () => {
      const { w, h, t } = s
      if (!w) return
      g.clearRect(0, 0, w, h)
      const cx = w / 2
      const cy = h * 0.45
      const R = Math.min(w * 0.22, h * 0.21)
      const rx = Math.min(w * 0.4, 330)
      const ry = h * 0.32

      const glow = g.createRadialGradient(cx, cy, 0, cx, cy, R * 2.1)
      glow.addColorStop(0, `rgba(151,247,196, ${0.16 + s.boost * 0.18})`)
      glow.addColorStop(0.5, 'rgba(123,177,146, 0.1)')
      glow.addColorStop(1, 'rgba(0,0,0, 0)')
      g.fillStyle = glow
      g.fillRect(0, 0, w, h)

      // the orbit the categories ride on
      g.strokeStyle = 'rgba(151,247,196, 0.22)'
      g.lineWidth = 1
      g.setLineDash([3, 7])
      g.lineDashOffset = -t * 8
      g.beginPath()
      g.ellipse(cx, cy, rx, ry, 0, 0, TAU)
      g.stroke()
      g.setLineDash([])

      // ── the core ──
      const power = s.sel >= 0 ? COLORS[categories[s.sel].id] : '#2FE07A'
      const tick = Math.floor(t * 12)
      g.globalCompositeOperation = 'lighter'
      g.lineCap = 'round'

      for (const [tilt, speed, size] of GYRO) {
        const ay = s.spin * speed * 2
        const pts = Array.from({ length: 49 }, (_, i) => {
          const a = (i / 48) * TAU
          const x0 = Math.cos(a) * size
          const y0 = Math.sin(a) * size * Math.cos(tilt)
          const z0 = Math.sin(a) * size * Math.sin(tilt)
          const x = x0 * Math.cos(ay) + z0 * Math.sin(ay)
          const z = -x0 * Math.sin(ay) + z0 * Math.cos(ay)
          const f = 3.2 / (3.2 - z)
          return [cx + x * R * f, cy + y0 * R * f, z]
        })
        for (let i = 0; i < 48; i++) {
          const p = pts[i]
          const q = pts[i + 1]
          const near = Math.max(0, Math.min(1, (p[2] + 1.2) / 2.4))
          g.strokeStyle = IRON
          g.globalAlpha = 0.14 + near * 0.5
          g.lineWidth = 2 + near * 5
          g.beginPath()
          g.moveTo(p[0], p[1])
          g.lineTo(q[0], q[1])
          g.stroke()
          g.strokeStyle = power
          g.globalAlpha = 0.3 + near * 0.7
          g.lineWidth = 1.2
          g.stroke()
          if (i % 8 === 0) {
            g.fillStyle = '#E2B866'
            g.globalAlpha = 0.4 + near * 0.6
            g.beginPath()
            g.arc(p[0], p[1], 1.5 + near * 2, 0, TAU)
            g.fill()
          }
        }
      }

      // the reactor: a ball of energy that beats, throwing sparks to its rings
      const beat = 1 + Math.sin(t * 3) * 0.06 + s.boost * 0.2
      const orb = g.createRadialGradient(cx, cy, 0, cx, cy, R * 0.66 * beat)
      orb.addColorStop(0, 'rgba(255,255,255, 0.98)')
      orb.addColorStop(0.22, power)
      orb.addColorStop(1, 'rgba(0,0,0, 0)')
      g.globalAlpha = 1
      g.fillStyle = orb
      g.beginPath()
      g.arc(cx, cy, R * 0.66 * beat, 0, TAU)
      g.fill()
      g.strokeStyle = '#E9FFF2'
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + t * 0.7 + Math.sin(tick * 1.7 + i)
        const reach = R * (0.72 + 0.3 * Math.abs(Math.sin(tick * 0.9 + i * 2.1)))
        g.globalAlpha = 0.55 + s.boost * 0.3
        g.lineWidth = 1.2
        bolt(g, cx + Math.cos(a) * R * 0.18, cy + Math.sin(a) * R * 0.18, cx + Math.cos(a) * reach, cy + Math.sin(a) * reach, tick + i * 7, 16)
      }

      // ── nodes: beams, satellites, and where each button goes ──
      categories.forEach((item, i) => {
        const a = s.orbit + (i / N) * TAU
        const depth = Math.sin(a)
        const x = cx + Math.cos(a) * rx
        const y = cy + depth * ry
        const color = COLORS[item.id]
        const on = i === s.sel
        const lit = on || i === s.hover
        g.globalAlpha = lit ? 0.95 : 0.14 + (depth + 1) * 0.08
        g.strokeStyle = color
        g.lineWidth = lit ? 2.2 : 1
        if (lit) bolt(g, cx, cy, x, y, tick + i * 11, 26) // power arcs into the one you choose
        g.beginPath()
        g.moveTo(cx, cy)
        g.quadraticCurveTo((cx + x) / 2, (cy + y) / 2 - 40, x, y)
        g.stroke()
        // one bright packet travelling out to each node
        const k = (t * (lit ? 0.9 : 0.35) + i * 0.17) % 1
        const u = 1 - k
        g.globalAlpha = lit ? 1 : 0.7
        g.fillStyle = color
        g.beginPath()
        g.arc(u * u * cx + 2 * u * k * ((cx + x) / 2) + k * k * x, u * u * cy + 2 * u * k * ((cy + y) / 2 - 40) + k * k * y, lit ? 3.6 : 2.2, 0, TAU)
        g.fill()
        // a moon for each event in the category
        const moons = events.filter((e) => e.category === item.id).length
        for (let m = 0; m < moons; m++) {
          const b = t * 1.1 + (m / moons) * TAU + i
          g.globalAlpha = lit ? 1 : 0.5
          g.beginPath()
          g.arc(x + Math.cos(b) * (on ? 52 : 40), y + Math.sin(b) * (on ? 20 : 15), lit ? 3.2 : 2, 0, TAU)
          g.fill()
        }
        const el = nodes.current[i]
        if (el) {
          const scale = on ? 1.14 : 0.8 + (depth + 1) * 0.11
          const half = (el.offsetWidth * scale) / 2 + 6 // keep the whole pill inside the card on narrow screens
          const bx = Math.min(w - half, Math.max(half, x))
          el.style.transform = `translate(${bx.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) scale(${scale.toFixed(3)})`
          el.style.opacity = on || i === s.hover ? 1 : (0.62 + (depth + 1) * 0.19).toFixed(2)
          el.style.zIndex = 10 + Math.round(depth * 5)
        }
      })

      for (const r of s.rings) {
        g.globalAlpha = 1 - r.t
        g.strokeStyle = '#97F7C4'
        g.lineWidth = 2
        g.beginPath()
        g.arc(r.x, r.y, r.t * 220, 0, TAU)
        g.stroke()
      }
      g.globalAlpha = 1
      g.globalCompositeOperation = 'source-over'
    }

    const stop = ticker.add((dt) => {
      const r = cv.getBoundingClientRect()
      if (r.bottom < 0 || r.top > window.innerHeight) return
      const still = calm()
      if (still && !s.dirty && !s.drag) return
      s.dirty = false
      if (!still) {
        s.t += dt
        s.boost = Math.max(0, s.boost - dt * 0.8)
        s.spin += dt * (0.22 + s.boost * 3)
        s.rings = s.rings.filter((ring) => (ring.t += dt * 1.4) < 1)
        if (!s.drag) {
          if (s.sel >= 0) s.orbit += wrap(FRONT - (s.sel / N) * TAU - s.orbit) * Math.min(1, dt * 4)
          else {
            s.orbit += s.vel + (s.hover < 0 ? dt * 0.09 : 0)
            s.vel *= 0.94
          }
        }
      }
      draw()
    })
    return () => { stop(); ro?.disconnect() }
  }, [])

  const down = (e) => {
    if (e.button !== 0 || e.target.closest('button')) return
    const s = S.current
    s.drag = e.clientX
    s.moved = 0
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const move = (e) => {
    const s = S.current
    if (s.drag == null) return
    const d = e.clientX - s.drag
    s.drag = e.clientX
    s.moved += Math.abs(d)
    s.orbit -= d * 0.006
    s.spin -= d * 0.008
    s.vel = -d * 0.006
    s.dirty = true
    if (s.moved > 24 && s.sel >= 0) onAll()
  }
  const up = (e) => {
    const s = S.current
    if (s.drag == null) return
    s.drag = null
    if (s.moved > 6 || e.type === 'pointercancel') return
    const r = e.currentTarget.getBoundingClientRect()
    s.rings.push({ x: e.clientX - r.left, y: e.clientY - r.top, t: 0 })
    s.boost = 0.7
    s.dirty = true
    playTick(2)
  }
  const hover = (i) => {
    S.current.hover = i
    S.current.dirty = true
  }

  const travel = (e) => {
    const i = categories.findIndex((c) => c.id === e.category)
    onEvent({ ...e, cat: { ...categories[i], i } })
  }
  /** The core thinks for a moment, then flies you to an event of its choosing. */
  const surprise = () => {
    if (rolling) return
    const pickOne = events[Math.floor(Math.random() * events.length)]
    if (calm()) return travel(pickOne)
    setRolling(true)
    S.current.boost = 2.2
    let n = 0
    const tick = () => {
      playTick(n)
      S.current.hover = n % N
      if (++n < 14) timer.current = setTimeout(tick, 55 + n * 6)
      else {
        S.current.hover = -1
        setRolling(false)
        travel(pickOne)
      }
    }
    tick()
  }

  const mine = sel >= 0 ? events.filter((e) => e.category === cat) : []

  return (
    <div className="ncore" ref={innerRef}>
      <div className="ncore__stage" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <canvas ref={canvas} aria-hidden="true" />
        <p className="ncore__read mono" aria-hidden="true">{rolling ? 'Doom is deciding…' : `Doom core · ${events.length} events inside`}</p>
        <div className="ncore__hud" style={sel >= 0 ? { '--c': COLORS[cat] } : undefined} aria-live="polite">
          <b>{sel >= 0 ? categories[sel].label : 'Pick a power'}</b>
          <span className="mono">{sel >= 0 ? `${mine.length} ${mine.length === 1 ? 'event' : 'events'} unlocked below` : 'Tap one of the four · drag to turn the core'}</span>
        </div>
        {categories.map((c, i) => (
          <button
            type="button"
            key={c.id}
            ref={(el) => (nodes.current[i] = el)}
            className="ncore__node"
            style={{ '--c': tint(COLORS[c.id]) }}
            data-cat={c.id}
            aria-pressed={cat === c.id}
            onClick={(e) => onPick(c.id, e)}
            onPointerEnter={() => hover(i)}
            onPointerLeave={() => hover(-1)}
            onFocus={() => hover(i)}
            onBlur={() => hover(-1)}
            data-cursor="Open"
          >
            <b>{c.short}</b>
            <span className="mono">{events.filter((e) => e.category === c.id).length}</span>
          </button>
        ))}
      </div>
      <div className="ncore__tray" style={sel >= 0 ? { '--c': COLORS[cat] } : undefined}>
        <p className="ncore__label mono">1 Tap a power · 2 Open an event · 3 Add it to your pass</p>
        <div className="ncore__events">
          {mine.map((e) => (
            <button type="button" key={e.id} data-ev={e.id} className="ncore__ev mono" onClick={() => travel(e)}>
              {e.name} <span aria-hidden="true">→</span>
            </button>
          ))}
          <button type="button" className="ncore__ev ncore__ev--roll mono" onClick={surprise} disabled={rolling}>
            Let doom decide
          </button>
        </div>
      </div>
    </div>
  )
}

