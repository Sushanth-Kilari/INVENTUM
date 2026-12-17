import { useEffect, useRef, useState } from 'react'
import { categories, events } from '../config/festData'
import { store, ticker } from '../lib/store'
import { useStill } from '../hooks/useStill'
import ChapterHead from './ChapterHead'
import { sfx } from '../lib/sound'
import { travel } from '../lib/warp'
import { isLite } from '../lib/lite'

/**
 * The time lab: a holographic strip you have to get right before it will take you anywhere.
 *  1. Twist it: give the loop 0 to 3 half-twists. Only the inverted Möbius (1) holds.
 *  2. Run the model.
 *  3. Hold to charge a jump: a power cell shrinks the hologram and lands you on that stop's events.
 * An emerald shard travels the strip to the chosen stop (drag it to scrub; after one lap it is on the other side).
 * Drag elsewhere to spin, put a hand (the pointer) through the light to bend it, tap for a shockwave.
 * A plain 2D canvas that only draws while on screen. Lite mode and reduced motion keep it still until touched.
 */
const TAU = Math.PI * 2
const N = categories.length
const VIALS = 4
const HALF = 0.52
const PHASE = 0.75 // where along the loop the half-twist shows
const JUMP_S = 1.8
const SIM_S = 3.4

const strip = (u, v, tw) => {
  const turn = (u * tw) / 2 + PHASE
  const r = 1 + v * Math.cos(turn)
  return [r * Math.cos(u), v * Math.sin(turn), r * Math.sin(u)]
}

function buildMesh(tw) {
  const segs = []
  for (const v of [-HALF, -HALF / 2, 0, HALF / 2, HALF]) {
    for (let i = 0; i < 120; i++) segs.push([strip((i / 120) * TAU, v, tw), strip(((i + 1) / 120) * TAU, v, tw)])
  }
  const panes = []
  for (let i = 0; i < 70; i++) {
    const a = (i / 70) * TAU
    const b = ((i + 1) / 70) * TAU
    segs.push([strip(a, -HALF, tw), strip(a, HALF, tw)])
    panes.push([strip(a, -HALF, tw), strip(a, HALF, tw), strip(b, HALF, tw), strip(b, -HALF, tw)])
  }
  return { tw, segs, panes }
}

const VERDICTS = {
  0: 'Flat loop: two sides. You would leave and never get back.',
  1: 'The model holds. One side, one loop: the jump is safe.',
  2: 'A full twist gives it two sides again. It collapses.',
  3: 'Too tightly wound. The signal shears apart.',
}
const stopU = (i) => (i / N) * TAU
const nearestStop = (u) => ((Math.round((u / TAU) * N) % N) + N) % N
const ease = (t) => t * t * (3 - 2 * t)
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const stopYaw = (i) => -Math.PI / 2 - (i / N) * TAU // the turn that puts stop i at the front
const eventsOf = (id) => events.filter((e) => e.category === id)

export default function TimeLab() {
  const box = useRef(null)
  const canvas = useRef(null)
  const meter = useRef(null)
  const [sel, setSel] = useState(0)
  const [vials, setVials] = useState(VIALS)
  const [busy, setBusy] = useState(null) // null | 'jump' | 'sim'
  const [stable, setStable] = useState(false)
  const [log, setLog] = useState('Hologram online. First, twist the loop.')
  const [twist, setTwist] = useState(0)
  const sideTag = useRef(null)
  const chargeBtn = useRef(null)
  const readout = useRef(null)
  const [verdict, setVerdict] = useState(null) // null | true (possible) | false
  const [grab, setGrab] = useState(false) // on touch screens: let a finger turn the model every way
  const still = useStill()
  const stillRef = useRef(still)
  stillRef.current = still

  const S = useRef({
    yaw: stopYaw(0), tilt: 0.62, aim: stopYaw(0), sel: 0, jump: -1, sim: -1, time: 0,
    drag: null, moved: 0, px: 0, py: 0, idle: 0, dirty: true, w: 0, h: 0, nodes: [], dust: [], onDone: null,
    zoom: 1, notch: 0, u: 0, goal: 0, follow: true, vyaw: 0, tw: 0, twGoal: 0, mesh: null, hand: null, waves: [], spider: null, side: 0, charge: -1, lit: {},
  })

  const choose = (i) => {
    const s = S.current
    // send the shard the short way round, and let the hologram turn to keep it in front
    const d = ((((stopU(i) - s.u) % TAU) + TAU + Math.PI) % TAU) - Math.PI
    s.goal = s.u + d
    s.sel = i
    s.follow = true
    s.idle = 0
    if (stillRef.current) s.u = s.goal
    s.dirty = true
    setSel(i)
    setLog(`Walking to ${categories[i].label}.`)
  }

  const setTw = (n) => {
    const s = S.current
    s.twGoal = n
    if (stillRef.current) s.tw = n
    s.dirty = true
    setTwist(n)
    setStable(false)
    setVerdict(null)
    setLog(n === 1 ? 'Inverted Möbius strip. Now test it.' : `${n} half-twists. Test it and see.`)
  }

  useEffect(() => {
    const s = S.current
    const cv = canvas.current
    const g = cv.getContext('2d')
    const small = window.matchMedia('(max-width: 760px)').matches

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2)
      s.w = box.current.clientWidth
      s.h = box.current.clientHeight
      cv.width = Math.round(s.w * dpr)
      cv.height = Math.round(s.h * dpr)
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      s.dirty = true
    }
    size()
    const ro = 'ResizeObserver' in window ? new ResizeObserver(size) : null
    ro?.observe(box.current)

    let seed = 5
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    s.dust = Array.from({ length: small ? 50 : 110 }, () => ({ a: rnd() * TAU, r: rnd(), y: rnd(), v: 0.04 + rnd() * 0.09 }))

    const draw = () => {
      const { w, h } = s
      if (!w || !h) return
      const cx = w / 2
      const cy = h * 0.42
      const jumping = s.jump >= 0
      const half = s.jump < 0.5 ? s.jump * 2 : (s.jump - 0.5) * 2
      const shrink = !jumping ? 1 : s.jump < 0.5 ? 1 - ease(half) * 0.96 : 0.04 + ease(half) * 0.96
      const heat = jumping ? Math.sin(s.jump * Math.PI) : 0 // how red the particles make everything
      const glitch = s.sim >= 0 ? Math.sin(s.sim * Math.PI) * 0.07 : 0
      const k = Math.min(w * 0.29, h * 0.39) * shrink * s.zoom
      const cyaw = Math.cos(s.yaw)
      const syaw = Math.sin(s.yaw)
      const flip = s.sim >= 0 ? ease(s.sim) * TAU : 0
      const ct = Math.cos(s.tilt + flip)
      const st = Math.sin(s.tilt + flip)
      const project = ([x, y, z]) => {
        const x1 = x * cyaw - z * syaw
        const z1 = x * syaw + z * cyaw
        const y2 = y * ct - z1 * st
        const z2 = y * st + z1 * ct
        const f = 3.4 / (3.4 + z2)
        const j = glitch ? Math.sin(x * 23 + z * 17 + s.time * 31) * glitch : 0
        let sx = cx + (x1 + j) * k * f
        let sy = cy + y2 * k * f
        // a hand in the light: nearby threads bow away from it
        if (s.hand) {
          const dx = sx - s.hand[0]
          const dy = sy - s.hand[1]
          const d2 = dx * dx + dy * dy
          if (d2 < 8100) {
            const d = Math.sqrt(d2) || 1
            const push = (1 - d / 90) ** 2 * 34
            sx += (dx / d) * push
            sy += (dy / d) * push
          }
        }
        for (const wv of s.waves) {
          const dx = sx - wv.x
          const dy = sy - wv.y
          const d = Math.hypot(dx, dy) || 1
          const near = Math.exp(-(((d - wv.t * 520) / 36) ** 2)) * (1 - wv.t / 0.9) * 22
          sx += (dx / d) * near
          sy += (dy / d) * near
        }
        return [sx, sy, z2]
      }
      if (!s.mesh || Math.abs(s.mesh.tw - s.tw) > 0.0005) s.mesh = buildMesh(s.tw)
      const tone = (a) => `rgba(${Math.round(120 + 135 * heat)}, ${Math.round(245 - 50 * heat)}, ${Math.round(178 - 90 * heat)}, ${a})`

      g.clearRect(0, 0, w, h)

      // projector: a disc on the bench throwing a cone of light up into the hologram
      const by = h * 0.9
      const bw = Math.min(w * 0.36, h * 0.55)
      const cone = g.createLinearGradient(0, by, 0, cy - 30)
      cone.addColorStop(0, tone(0.26))
      cone.addColorStop(1, tone(0))
      g.fillStyle = cone
      g.beginPath()
      g.moveTo(cx - bw * 0.45, by)
      g.lineTo(cx - bw * 1.25, cy - 30)
      g.lineTo(cx + bw * 1.25, cy - 30)
      g.lineTo(cx + bw * 0.45, by)
      g.fill()
      g.lineWidth = 1.5
      ;[1, 0.72, 0.46].forEach((m, i) => {
        g.strokeStyle = stable && i === 1 ? 'rgba(255,196,92, 0.9)' : tone(0.7 - i * 0.18)
        g.beginPath()
        g.ellipse(cx, by, bw * m * 0.7, bw * m * 0.14, 0, 0, TAU)
        g.stroke()
      })

      g.globalCompositeOperation = 'lighter'

      for (let i = 0; i < s.mesh.panes.length; i++) {
        const c = s.mesh.panes[i].map(project)
        g.fillStyle = tone(i % 2 ? 0.05 : 0.1)
        g.beginPath()
        g.moveTo(c[0][0], c[0][1])
        for (let n = 1; n < 4; n++) g.lineTo(c[n][0], c[n][1])
        g.fill()
      }

      // the workbench rings: three circles that turn with the model, so every angle can be read
      const ring = (plane, r, color) => {
        g.beginPath()
        for (let i = 0; i <= 72; i++) {
          const a = (i / 72) * TAU
          const c = Math.cos(a) * r
          const d = Math.sin(a) * r
          const p = project(plane === 0 ? [c, 0, d] : plane === 1 ? [c, d, 0] : [0, c, d])
          if (i) g.lineTo(p[0], p[1])
          else g.moveTo(p[0], p[1])
        }
        g.strokeStyle = color
        g.lineWidth = 1
        g.stroke()
        g.fillStyle = color
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * TAU
          const c = Math.cos(a) * r
          const d = Math.sin(a) * r
          const p = project(plane === 0 ? [c, 0, d] : plane === 1 ? [c, d, 0] : [0, c, d])
          g.fillRect(p[0] - 1.5, p[1] - 1.5, 3, 3)
        }
      }
      ring(0, 1.42, 'rgba(226,184,102, 0.42)')
      ring(1, 1.34, tone(0.26))
      ring(2, 1.26, tone(0.2))

      // Doom's core in the middle of the loop: it reaches out to the stop you picked
      const mid = project([0, 0, 0])
      const reach = project(strip(stopU(s.sel), 0, s.tw))
      const core = g.createRadialGradient(mid[0], mid[1], 0, mid[0], mid[1], k * 0.34)
      core.addColorStop(0, 'rgba(255,255,255, 0.9)')
      core.addColorStop(0.3, tone(0.75))
      core.addColorStop(1, tone(0))
      g.fillStyle = core
      g.beginPath()
      g.arc(mid[0], mid[1], k * (0.34 + Math.sin(s.time * 3) * 0.025), 0, TAU)
      g.fill()
      if (!jumping) {
        const flick = Math.floor(s.time * 11)
        g.strokeStyle = 'rgba(233,255,242, 0.6)'
        g.lineWidth = 1.2
        g.beginPath()
        g.moveTo(mid[0], mid[1])
        for (let i = 1; i <= 8; i++) {
          const n = Math.sin(flick * 12.9898 + i * 78.233) * 43758.5453
          const off = i < 8 ? (n - Math.floor(n) - 0.5) * 22 : 0
          g.lineTo(mid[0] + ((reach[0] - mid[0]) * i) / 8 + off, mid[1] + ((reach[1] - mid[1]) * i) / 8 - off)
        }
        g.stroke()
      }

      // while testing: a scanning sheet of light sweeps the model
      if (s.sim >= 0) {
        const sweep = cy + Math.sin(s.sim * TAU * 2.5) * k * 1.3
        const beam = g.createLinearGradient(0, sweep - 26, 0, sweep + 26)
        beam.addColorStop(0, tone(0))
        beam.addColorStop(0.5, 'rgba(226,255,238, 0.5)')
        beam.addColorStop(1, tone(0))
        g.fillStyle = beam
        g.fillRect(cx - k * 1.7, sweep - 26, k * 3.4, 52)
      }

      // the strip, drawn back to front in four depth layers
      const bins = [[], [], [], []]
      for (const [a, b] of s.mesh.segs) {
        const p = project(a)
        const q = project(b)
        bins[clamp(Math.floor(((p[2] + q[2]) / 2 + 1.4) / 0.7), 0, 3)].push(p, q)
      }
      const alpha = [0.9, 0.6, 0.36, 0.2]
      for (let n = 3; n >= 0; n--) {
        g.beginPath()
        for (let i = 0; i < bins[n].length; i += 2) {
          g.moveTo(bins[n][i][0], bins[n][i][1])
          g.lineTo(bins[n][i + 1][0], bins[n][i + 1][1])
        }
        g.lineWidth = 5
        g.strokeStyle = tone(alpha[n] * 0.14)
        g.stroke()
        g.lineWidth = 1.1
        g.strokeStyle = tone(alpha[n])
        g.stroke()
      }

      // a signal running round the edge: with an odd twist it needs two laps to get home
      const lap = (s.time * 1.3) % (TAU * 2)
      const odd = Math.round(s.tw) % 2 === 1
      const dot = project(strip(lap % TAU, odd && lap >= TAU ? -HALF : HALF, s.tw))
      g.fillStyle = '#FFFFFF'
      g.beginPath()
      g.arc(dot[0], dot[1], 3.4, 0, TAU)
      g.fill()

      // rising dust, or particles rushing inward during a jump
      for (const d of s.dust) {
        let x, y
        if (jumping) {
          const pull = (d.y + s.jump * 3) % 1
          const rad = (1 - pull) * Math.max(w, h) * 0.55
          x = cx + Math.cos(d.a) * rad
          y = cy + Math.sin(d.a) * rad
          g.strokeStyle = `rgba(255, ${Math.round(60 + d.r * 120)}, ${Math.round(80 + d.r * 90)}, ${0.25 + pull * 0.6})`
          g.lineWidth = 1.5
          g.beginPath()
          g.moveTo(x, y)
          g.lineTo(x + Math.cos(d.a) * 22 * pull, y + Math.sin(d.a) * 22 * pull)
          g.stroke()
        } else {
          const rise = (d.y + s.time * d.v) % 1
          x = cx + Math.cos(d.a) * d.r * bw * (0.6 + rise * 0.7)
          y = by - rise * (by - 20)
          g.fillStyle = tone((1 - rise) * 0.55)
          g.fillRect(x, y, 2, 2)
        }
      }

      // quantum rings while small
      if (jumping) {
        for (let i = 0; i < 6; i++) {
          const rr = ((i / 6 + s.jump * 2.4) % 1) * Math.max(w, h) * 0.5
          g.strokeStyle = `rgba(82,242,151, ${heat * (1 - rr / (Math.max(w, h) * 0.5))})`
          g.lineWidth = 2
          g.beginPath()
          g.ellipse(cx, cy, rr, rr * 0.62, 0, 0, TAU)
          g.stroke()
        }
      }

      g.globalCompositeOperation = 'source-over'

      // one stop per category
      s.nodes = categories.map((c, i) => {
        const [x, y, z] = project(strip(stopU(i), 0, s.tw))
        return { i, x, y, z, short: c.short }
      })
      if (!jumping) {
        g.textAlign = 'center'
        g.font = `600 ${small ? 10 : 12}px "JetBrains Mono Variable", monospace`
        for (const n of [...s.nodes].sort((a, b) => b.z - a.z)) {
          const on = n.i === s.sel
          const lit = s.lit[n.i] ? Math.max(0, 1 - (s.time - s.lit[n.i]) / 0.8) : 0
          if (lit) {
            g.globalAlpha = lit
            g.strokeStyle = '#FFFFFF'
            g.lineWidth = 2
            g.beginPath()
            g.arc(n.x, n.y, 10 + (1 - lit) * 22, 0, TAU)
            g.stroke()
          }
          g.globalAlpha = on ? 1 : clamp(0.75 - n.z * 0.3, 0.3, 1)
          g.fillStyle = on ? '#FFC45C' : '#142C20'
          g.strokeStyle = on ? '#FFFFFF' : '#97F7C4'
          g.lineWidth = 2
          g.beginPath()
          for (let e = 0; e < 6; e++) {
            const a = (e / 6) * TAU + Math.PI / 6
            const r = on ? 11 : 7.5
            if (e) g.lineTo(n.x + Math.cos(a) * r, n.y + Math.sin(a) * r)
            else g.moveTo(n.x + Math.cos(a) * r, n.y + Math.sin(a) * r)
          }
          g.closePath()
          g.fill()
          g.stroke()
          if (on) {
            g.strokeStyle = '#FFC45C'
            g.setLineDash([6, 5])
            g.beginPath()
            g.arc(n.x, n.y, 18, s.time, s.time + TAU)
            g.stroke()
            g.setLineDash([])
          }
          g.fillStyle = on ? '#FFC45C' : '#E5F9EC'
          g.fillText(n.short.toUpperCase(), n.x, n.y - (on ? 25 : 13))
        }
        g.globalAlpha = 1

        // the traveller: a shard on the strip, with a trail behind it
        const here = project(strip(s.u, 0, s.tw))
        const ahead = project(strip(s.u + 0.06, 0, s.tw))
        const under = odd && Math.floor(s.u / TAU) % 2 !== 0
        g.strokeStyle = 'rgba(255,255,255,0.75)'
        g.lineWidth = 1.4
        g.beginPath()
        for (let i = 0; i <= 16; i++) {
          const p = project(strip(s.u - (i / 16) * 0.7, 0, s.tw))
          if (i) g.lineTo(p[0], p[1])
          else g.moveTo(p[0], p[1])
        }
        g.stroke()
        s.spider = { x: here[0], y: here[1] }
        const pulse = Math.abs(s.goal - s.u) > 0.01 || s.drag === 'walk' ? Math.sin(s.u * 40) * 1.5 : 0
        g.save()
        g.translate(here[0], here[1])
        g.rotate(Math.atan2(ahead[1] - here[1], ahead[0] - here[0]) + Math.PI / 2)
        g.scale(1, under ? -1 : 1)
        g.strokeStyle = under ? '#F4CE7E' : '#B9FFD6'
        g.fillStyle = under ? 'rgba(226,184,102,0.75)' : 'rgba(47,224,122,0.75)'
        g.lineWidth = 1.6
        g.lineJoin = 'round'
        g.beginPath()
        g.moveTo(0, -15 - pulse)
        g.lineTo(8 + pulse, -2)
        g.lineTo(0, 13)
        g.lineTo(-8 - pulse, -2)
        g.closePath()
        g.fill()
        g.stroke()
        g.beginPath()
        g.moveTo(0, -15 - pulse)
        g.lineTo(0, 13)
        g.stroke()
        g.restore()
      }
      // shockwave rings
      for (const wv of s.waves) {
        g.strokeStyle = `rgba(151,247,196, ${0.8 * (1 - wv.t / 0.9)})`
        g.lineWidth = 2
        g.beginPath()
        g.arc(wv.x, wv.y, wv.t * 520, 0, TAU)
        g.stroke()
      }
    }

    const stop = ticker.add((dt) => {
      const r = box.current.getBoundingClientRect()
      if (r.bottom < 0 || r.top > window.innerHeight) return
      const walking = Math.abs(s.goal - s.u) > 0.004
      const moving = s.jump >= 0 || s.sim >= 0 || s.drag || s.waves.length || walking || s.charge >= 0 || Math.abs(s.tw - s.twGoal) > 0.001
      if (stillRef.current && !moving && !s.dirty) return
      if (!stillRef.current || moving) s.time += dt
      s.idle += dt

      s.tw += (s.twGoal - s.tw) * Math.min(1, dt * 6)
      if (Math.abs(s.twGoal - s.tw) < 0.002) s.tw = s.twGoal
      s.waves = s.waves.filter((wv) => (wv.t += dt) < 0.9)

      // the shard moves at a steady pace and pings each stop it passes
      if (walking && s.drag !== 'walk') {
        const before = nearestStop(s.u)
        const pace = Math.max(1.4, Math.abs(s.goal - s.u) * 2.6)
        s.u += Math.sign(s.goal - s.u) * Math.min(Math.abs(s.goal - s.u), pace * dt)
        const after = nearestStop(s.u)
        if (after !== before) s.lit[after] = s.time
        if (Math.abs(s.goal - s.u) <= 0.004) s.onDone?.('walk')
      }
      if (!stillRef.current && !walking && !s.drag && s.sim < 0 && s.jump < 0 && s.charge < 0 && s.idle > 1.5) {
        const before = nearestStop(s.u)
        s.u += dt * 0.42
        s.goal = s.u
        const after = nearestStop(s.u)
        if (after !== before) s.lit[after] = s.time
      }
      const odd = Math.round(s.tw) % 2 === 1
      const side = odd && Math.abs(Math.floor(s.u / TAU + 0.02)) % 2 === 1 ? 1 : 0
      if (side !== s.side) {
        s.side = side
        if (sideTag.current) sideTag.current.textContent = side ? 'SHARD: OTHER SIDE, INVERTED' : 'SHARD: SIDE A'
      }

      if (s.charge >= 0) {
        s.charge += dt / 0.9
        chargeBtn.current?.style.setProperty('--p', Math.min(1, s.charge))
        if (s.charge >= 1) {
          s.charge = -1
          chargeBtn.current?.style.setProperty('--p', 0)
          s.onDone?.('charged')
        }
      }

      if (s.sim >= 0) {
        s.sim += dt / SIM_S
        s.yaw += dt * Math.sin(Math.min(1, s.sim) * Math.PI) * 7
        if (meter.current) meter.current.style.width = `${Math.min(100, s.sim * 100)}%`
        if (s.sim >= 1) {
          s.sim = -1
          s.follow = true
          s.onDone?.('sim')
        }
      } else if (s.jump >= 0) {
        s.jump += dt / JUMP_S
        // at the smallest point the hologram flies on: a warp carries you to the events
        if (!s.warped && s.jump >= 0.5 && !stillRef.current && !store.reduced && !isLite()) {
          s.warped = true
          s.onWarp?.()
        }
        if (s.jump >= 1) {
          s.jump = -1
          s.onDone?.('jump')
        }
      } else if (s.drag !== 'turn') {
        if (s.follow) {
          // ease the camera round to the shard, the short way
          const d = ((((-Math.PI / 2 - s.u - s.yaw) % TAU) + TAU + Math.PI) % TAU) - Math.PI
          s.yaw += d * Math.min(1, dt * 5)
        } else {
          s.yaw += s.vyaw
          s.vyaw *= 0.95
          if (!stillRef.current && Math.abs(s.vyaw) < 0.002 && s.idle > 4) s.yaw += dt * 0.18
        }
      }
      s.dirty = false
      draw()

      const deg = (a) => Math.round(((a % TAU) + TAU) % TAU * (180 / Math.PI))
      if (readout.current) {
        readout.current.textContent = s.sim >= 0
          ? `TESTING ${Math.round(s.sim * 100)}% · ${Math.round(s.sim * 48213).toLocaleString('en-IN')} TIMELINES CHECKED`
          : `TURN ${deg(s.yaw)}° · TILT ${deg(s.tilt)}° · ${s.zoom.toFixed(1)}×`
      }
      const notch = Math.floor((s.yaw + s.tilt) / (TAU / 20))
      if (notch !== s.notch) {
        s.notch = notch
        if (s.drag === 'turn') sfx('turn')
      }
    })

    return () => { stop(); ro?.disconnect() }
  }, [stable])

  const openEvents = (id) => {
    window.dispatchEvent(new CustomEvent('inventum:category', { detail: id }))
    document.getElementById('events')?.scrollIntoView({ behavior: store.reduced ? 'auto' : 'smooth', block: 'start' })
  }
  const finishSim = () => {
    const good = twist === 1
    setStable(good)
    setVerdict(good)
    setLog(VERDICTS[twist])
    sfx(good ? 'good' : 'bad')
    if (!good && !stillRef.current) {
      const s = S.current
      s.waves.push({ x: s.w / 2, y: s.h * 0.42, t: 0 })
      if (navigator.vibrate) navigator.vibrate([30, 40, 30])
    }
  }
  const fire = () => {
    setVials((v) => v - 1)
    if (stillRef.current) {
      openEvents(categories[S.current.sel].id)
      return
    }
    sfx('jump')
    setVerdict(null)
    setBusy('jump')
    setLog('Power cell released. Shrinking to quantum size…')
    if (navigator.vibrate) navigator.vibrate([12, 60, 24])
    S.current.idle = 0
    S.current.warped = false
    S.current.jump = 0
  }
  S.current.onWarp = () => {
    const c = categories[S.current.sel]
    const r = box.current.getBoundingClientRect()
    store.warpTone = 'prime'
    travel({
      label: c.label,
      origin: { x: r.left + r.width / 2, y: r.top + r.height * 0.42 },
      onPeak: () => {
        window.dispatchEvent(new CustomEvent('inventum:category', { detail: c.id }))
        document.getElementById('events')?.scrollIntoView({ behavior: 'instant', block: 'start' })
      },
    })
  }
  S.current.onDone = (kind) => {
    if (kind === 'walk') return setLog(`At ${categories[S.current.sel].label}.`)
    if (kind === 'charged') return fire()
    setBusy(null)
    if (kind === 'sim') finishSim()
    else {
      const c = categories[S.current.sel]
      setLog(`Arrived at ${c.label}.`)
      if (!S.current.warped) openEvents(c.id)
    }
  }

  const runModel = () => {
    if (busy) return
    if (stillRef.current) return finishSim()
    // the button can sit below the hologram (phones): bring the test into view
    const r = box.current.getBoundingClientRect()
    if (r.top < 60 || r.bottom > window.innerHeight) window.scrollBy({ top: r.top - 70, behavior: 'smooth' })
    sfx('sim')
    setBusy('sim')
    setStable(false)
    setVerdict(null)
    setLog('Folding time…')
    S.current.sim = 0
  }
  const ready = () => {
    if (busy) return false
    if (!vials) setLog('No power cells left. Refill them.')
    else if (!stable) setLog('Not yet. The model has to hold first: twist it once, then test it.')
    else return true
    return false
  }
  const charge = () => {
    if (!ready()) return
    sfx('charge')
    S.current.charge = 0
    S.current.dirty = true
    setLog('Charging. Keep holding…')
  }
  const letGo = () => {
    const s = S.current
    if (s.charge < 0) return
    s.charge = -1
    chargeBtn.current?.style.setProperty('--p', 0)
    setLog('Jump cancelled. Hold until the bar fills.')
  }

  // ── pointer: drag the shard to scrub, drag elsewhere to spin, tap for a shockwave ──
  const local = (e) => {
    const r = box.current.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }
  const turn = (dyaw, dtilt, zoom = 1) => {
    const s = S.current
    s.follow = false
    s.vyaw = 0
    s.yaw += dyaw
    s.tilt += dtilt
    s.zoom = clamp(s.zoom * zoom, 0.6, 1.6)
    s.idle = 0
    s.dirty = true
    sfx('turn')
  }
  const home = () => {
    const s = S.current
    s.follow = true
    s.tilt = 0.62
    s.zoom = 1
    s.dirty = true
  }
  const keys = (e) => {
    const move = { ArrowLeft: [0.26, 0], ArrowRight: [-0.26, 0], ArrowUp: [0, -0.22], ArrowDown: [0, 0.22] }[e.key]
    if (!move || e.target !== e.currentTarget) return
    e.preventDefault()
    turn(...move)
  }
  const down = (e) => {
    if (e.button !== 0 || busy || e.target.closest('.lab__pad')) return
    setVerdict(null)
    const s = S.current
    const [x, y] = local(e)
    const onSpider = s.spider && Math.hypot(s.spider.x - x, s.spider.y - y) < 30
    s.drag = onSpider ? 'walk' : 'turn'
    s.moved = 0; s.px = e.clientX; s.py = e.clientY; s.vyaw = 0
    e.preventDefault()
  }
  const move = (e) => {
    const s = S.current
    if (e.pointerType === 'mouse') s.hand = local(e)
    s.dirty = true
    if (!s.drag) return
    const dx = e.clientX - s.px
    const dy = e.clientY - s.py
    s.px = e.clientX; s.py = e.clientY
    s.moved += Math.abs(dx) + Math.abs(dy)
    if (s.moved > 6 && !e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId)
    s.idle = 0
    if (s.drag === 'walk') {
      const before = nearestStop(s.u)
      s.u += dx * 0.012
      s.goal = s.u
      s.follow = true
      const now = nearestStop(s.u)
      if (now !== before) {
        s.lit[now] = s.time
        s.sel = now
        setSel(now)
      }
    } else if (s.moved > 6) {
      s.follow = false
      const way = Math.cos(s.tilt) < 0 ? -1 : 1 // upside down, left and right swap over
      s.yaw -= dx * 0.008 * way
      s.vyaw = -dx * 0.008 * way
      if (e.pointerType === 'mouse' || grab) s.tilt += dy * 0.008
    }
  }
  const up = (e) => {
    const s = S.current
    const mode = s.drag
    if (!mode) return
    s.drag = null
    if (mode === 'walk') return choose(nearestStop(s.u))
    if (s.moved > 6 || e.type === 'pointercancel') return
    const [x, y] = local(e)
    const hit = s.nodes.filter((n) => Math.hypot(n.x - x, n.y - y) < 30).sort((a, b) => a.z - b.z)[0]
    if (hit) return choose(hit.i)
    s.waves.push({ x, y, t: 0 })
  }
  const away = () => {
    S.current.hand = null
    S.current.dirty = true
  }

  const cat = categories[sel]
  const mine = eventsOf(cat.id)

  return (
    <section id="anatomy" className="timelab chapter" aria-labelledby="lab-t">
      <div className="wrap">
        <ChapterHead index="✦" kicker="Doom’s time lab — Bend time" title={<span id="lab-t">Time travel never stops.</span>}>
          Is time travel possible? Grab the model, turn it any way you like, twist it until it holds, test it, then jump.
        </ChapterHead>

        <div className={`lab${busy === 'jump' ? ' is-jumping' : ''}`}>
          <div className={`lab__holo${grab ? ' is-grab' : ''}`} ref={box} tabIndex={0} role="group" aria-label="The time model. Arrow keys turn it." onKeyDown={keys} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={away}>
            <canvas ref={canvas} aria-hidden="true" />
            <p className="lab__k mono" aria-hidden="true">{stable ? 'MODEL STABLE' : `${twist} HALF-TWIST${twist === 1 ? '' : 'S'} · UNTESTED`}</p>
            <p className="lab__tag mono" ref={sideTag} aria-hidden="true">SHARD: SIDE A</p>
            <p className="lab__hint mono" ref={readout} aria-hidden="true" />
            {verdict !== null && (
              <div className={`lab__verdict${verdict ? ' is-yes' : ''}`} role="status">
                <b>{verdict ? 'Time travel is possible' : 'Not possible. Yet.'}</b>
                <span className="mono">{verdict ? 'Model holds. Now hold the jump button.' : 'Change the twist and test again.'}</span>
              </div>
            )}
            <div className="lab__pad mono" role="group" aria-label="Turn and zoom the model">
              <button type="button" className="lab__grab" aria-pressed={grab} onClick={() => setGrab(!grab)}>{grab ? 'Release' : 'Grab'}</button>
              <button type="button" aria-label="Turn left" onClick={() => turn(0.4, 0)}>◀</button>
              <button type="button" aria-label="Turn right" onClick={() => turn(-0.4, 0)}>▶</button>
              <button type="button" aria-label="Tip up" onClick={() => turn(0, -0.35)}>▲</button>
              <button type="button" aria-label="Tip down" onClick={() => turn(0, 0.35)}>▼</button>
              <button type="button" aria-label="Zoom in" onClick={() => turn(0, 0, 1.18)}>+</button>
              <button type="button" aria-label="Zoom out" onClick={() => turn(0, 0, 1 / 1.18)}>−</button>
              <button type="button" onClick={home}>Reset</button>
            </div>
            <div className="lab__meter" aria-hidden="true" hidden={busy !== 'sim'}><i ref={meter} /></div>
          </div>

          <div className="lab__side">
            <ol className="lab__steps mono">
              <li className={twist === 1 ? 'is-done' : 'is-now'}>Twist</li>
              <li className={stable ? 'is-done' : twist === 1 ? 'is-now' : ''}>Test</li>
              <li className={stable ? 'is-now' : ''}>Jump</li>
            </ol>
            <p className="lab__log mono" aria-live="polite">{log}</p>
            <div className="lab__twist mono" role="group" aria-label="Number of half twists in the loop">
              <span>Half-twists</span>
              {[0, 1, 2, 3].map((n) => (
                <button type="button" key={n} aria-pressed={twist === n} disabled={!!busy} onClick={() => setTw(n)}>{n}</button>
              ))}
            </div>
            <div className="lab__stop">
              <p className="mono">Stop {String(sel + 1).padStart(2, '0')} of {String(N).padStart(2, '0')}</p>
              <h3>{cat.label}</h3>
              <p>{cat.blurb}</p>
              <button type="button" className="lab__link mono" onClick={() => openEvents(cat.id)}>
                {mine.length} {mine.length === 1 ? 'event' : 'events'} · see them →
              </button>
            </div>

            <div className="lab__vials">
              <p className="mono">Power cells · {vials} of {VIALS}</p>
              <div aria-hidden="true">
                {Array.from({ length: VIALS }, (_, i) => <i key={i} className={i < vials ? 'is-full' : ''} />)}
              </div>
            </div>

            <div className="lab__actions mono">
              {vials ? (
                <button
                  type="button"
                  ref={chargeBtn}
                  className={`lab__jump${stable ? '' : ' is-locked'}`}
                  disabled={!!busy}
                  onPointerDown={(e) => e.button === 0 && charge()}
                  onPointerUp={letGo}
                  onPointerLeave={letGo}
                  onPointerCancel={letGo}
                  onContextMenu={(e) => e.preventDefault()}
                  onClick={(e) => e.detail === 0 && ready() && fire()}
                >
                  Hold to shrink and jump
                </button>
              ) : (
                <button type="button" className="lab__jump" onClick={() => { setVials(VIALS); setLog('Power cells refilled.') }}>Refill cells</button>
              )}
              <button type="button" onClick={runModel} disabled={!!busy}>Test if it’s possible</button>
            </div>
          </div>

          <div className="lab__chips mono" role="group" aria-label="Choose a stop">
            {categories.map((c, i) => (
              <button type="button" key={c.id} aria-pressed={sel === i} disabled={!!busy} onClick={() => choose(i)}>{c.short}</button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
