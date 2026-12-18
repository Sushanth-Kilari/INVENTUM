import { useEffect, useRef } from 'react'
import { store, ticker } from '../lib/store'
import { onTheme } from '../lib/theme'

const calm = () => store.reduced || document.documentElement.classList.contains('is-lite')

/**
 * The tree of timelines, Doomsday cut: bare jagged branches of braided light on an iron-bound trunk, a green
 * eclipse behind the crown, timelines burning away at their ends and now and then a strike of lightning down one
 * of them. Original drawing, generated here. The tree is painted once per size on its own canvas; a second canvas
 * carries only what moves.
 */
function grow(w, h, forkY, narrow) {
  let seed = 23
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const limbs = []
  const tips = []

  // few, hard kinks: thorned branches, not soft ones
  const branch = (x, y, angle, length, depth, width, path) => {
    const pts = [[x, y]]
    let a = angle
    for (let i = 1; i <= 4; i++) {
      a += (i % 2 ? 1 : -1) * (0.18 + rnd() * 0.3) + (-Math.PI / 2 - a) * 0.03
      x += Math.cos(a) * (length / 4)
      y += Math.sin(a) * (length / 4)
      pts.push([x, y])
      if (depth < 3 && i === 2 && rnd() < 0.5) {
        const side = a + (rnd() < 0.5 ? -1 : 1) * 1.1
        limbs.push({ pts: [[x, y], [x + Math.cos(side) * length * 0.16, y + Math.sin(side) * length * 0.16]], width: 1, depth: 0 })
      }
    }
    limbs.push({ pts, width, depth })
    const sofar = path.concat(pts.slice(1))
    if (!depth) return tips.push(sofar)
    const spread = 0.4 + rnd() * 0.32
    branch(x, y, a - spread, length * (0.7 + rnd() * 0.12), depth - 1, width * 0.62, sofar)
    branch(x, y, a + spread, length * (0.7 + rnd() * 0.12), depth - 1, width * 0.62, sofar)
    if (depth > 2 && rnd() < 0.4) branch(x, y, a + (rnd() - 0.5) * 0.3, length * 0.6, depth - 2, width * 0.5, sofar)
  }
  const boughs = [-2.75, -2.23, -1.76, -1.36, -0.91, -0.39]
  boughs.forEach((a) => branch(0, 0, a, 100, narrow ? 3 : 4, narrow ? 9 : 13, [[0, 0]]))

  let minX = 0
  let maxX = 0
  let minY = 0
  for (const l of limbs) for (const [x, y] of l.pts) {
    minX = Math.min(minX, x)
    maxX = Math.max(maxX, x)
    minY = Math.min(minY, y)
  }
  const top = Math.max(narrow ? 128 : 122, h * 0.14)
  const sx = (w * 0.47) / Math.max(maxX, -minX)
  const sy = (forkY - top) / -minY
  const place = ([x, y]) => [w / 2 + x * sx, forkY + y * sy]
  const wood = limbs.map((l) => ({ ...l, pts: l.pts.map(place) }))
  const routes = tips.map((t) => t.map(place))

  // trunk and roots, straight into screen units; the roots split the ground like cracks
  const trunk = Array.from({ length: 13 }, (_, i) => {
    const k = i / 12
    return [w / 2 + Math.sin(k * 5) * w * 0.005, h + (forkY - h) * k]
  })
  wood.push({ pts: trunk, width: narrow ? 20 : 40, depth: 6 })
  for (const [dx, lift] of [[-0.46, 0.015], [-0.28, -0.02], [-0.12, 0.01], [0.13, 0], [0.29, -0.015], [0.47, 0.02]]) {
    const root = Array.from({ length: 9 }, (_, i) => {
      const k = i / 8
      const jag = (i % 2 ? 1 : -1) * rnd() * 11 * (i < 8 ? 1 : 0)
      return [w / 2 + dx * w * k, h - (h - forkY) * 0.3 * (1 - k) ** 2 - h * lift * Math.sin(k * Math.PI) + jag * k]
    })
    wood.push({ pts: root, width: 7, depth: 2 })
  }
  return { wood, routes: routes.map((r) => trunk.concat(r.slice(1))), tips: routes.map((r) => r[r.length - 1]), trunk, rnd, top }
}

const line = (g, pts) => {
  g.beginPath()
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
  g.stroke()
}

/** an iron core with fine strands of light twisting round it */
function braid(g, { pts, width, depth }, index) {
  g.globalCompositeOperation = 'source-over'
  g.strokeStyle = 'rgba(2,12,8,0.9)'
  g.lineWidth = width * 0.95
  if (width > 2) line(g, pts)
  g.globalCompositeOperation = 'lighter'
  const strands = depth > 4 ? 9 : depth > 2 ? 4 : depth > 0 ? 2 : 1
  for (let s = 0; s < strands; s++) {
    const gold = (index + s) % 6 === 3
    const strand = pts.map(([x, y], i) => {
      const [px, py] = pts[Math.max(0, i - 1)]
      const [nx, ny] = pts[Math.min(pts.length - 1, i + 1)]
      const len = Math.hypot(nx - px, ny - py) || 1
      const off = strands > 1 ? Math.sin(i * 1.3 + (s / strands) * Math.PI * 2 + index) * width * 0.55 * (1 - (i / pts.length) * 0.35) : 0
      return [x - ((ny - py) / len) * off, y + ((nx - px) / len) * off]
    })
    g.strokeStyle = gold ? 'rgba(226,184,102,0.12)' : 'rgba(47,224,122,0.11)'
    g.lineWidth = 3 + width * 0.25
    line(g, strand)
    g.strokeStyle = gold ? 'rgba(246,212,138,0.82)' : depth ? 'rgba(76,236,146,0.8)' : 'rgba(150,255,196,0.55)'
    g.lineWidth = 0.7 + Math.min(1.2, width * 0.05)
    line(g, strand)
  }
}

/** a soft round light, painted once and stamped many times */
function orb(rgb) {
  const c = document.createElement('canvas')
  c.width = c.height = 48
  const g = c.getContext('2d')
  const fade = g.createRadialGradient(24, 24, 0, 24, 24, 24)
  fade.addColorStop(0, 'rgba(255,255,255,1)')
  fade.addColorStop(0.3, `rgba(${rgb},0.8)`)
  fade.addColorStop(1, `rgba(${rgb},0)`)
  g.fillStyle = fade
  g.fillRect(0, 0, 48, 48)
  return c
}

/** the eclipse: a black sun behind the crown, with a green corona and a broken ring of gold */
function eclipse(g, x, y, r) {
  const corona = g.createRadialGradient(x, y, r * 0.92, x, y, r * 1.75)
  corona.addColorStop(0, 'rgba(96,255,160,0.5)')
  corona.addColorStop(0.18, 'rgba(47,224,122,0.2)')
  corona.addColorStop(1, 'rgba(47,224,122,0)')
  g.fillStyle = corona
  g.beginPath()
  g.arc(x, y, r * 1.75, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = '#030806'
  g.beginPath()
  g.arc(x, y, r, 0, Math.PI * 2)
  g.fill()
  g.strokeStyle = 'rgba(170,255,208,0.85)'
  g.lineWidth = 1.6
  g.beginPath()
  g.arc(x, y, r, Math.PI * 0.95, Math.PI * 2.05)
  g.stroke()
  g.strokeStyle = 'rgba(232,192,108,0.55)'
  g.lineWidth = 2
  for (const [from, to] of [[1.06, 1.38], [1.44, 1.56], [1.63, 1.94]]) {
    g.beginPath()
    g.arc(x, y, r * 1.22, Math.PI * from, Math.PI * to)
    g.stroke()
  }
}

/** storm cloud rolled across the top of the sky, lit green from underneath */
function storm(g, w, depth, rnd) {
  for (let i = 0; i < 70; i++) {
    const x = rnd() * w
    const y = rnd() ** 1.6 * depth
    const r = w * (0.05 + rnd() * 0.09)
    const lit = i % 4 === 0
    const puff = g.createRadialGradient(x, y, 0, x, y, r)
    puff.addColorStop(0, lit ? 'rgba(34,122,78,0.2)' : 'rgba(1,6,4,0.55)')
    puff.addColorStop(1, lit ? 'rgba(34,122,78,0)' : 'rgba(1,6,4,0)')
    g.fillStyle = puff
    g.fillRect(x - r, y - r, r * 2, r * 2)
  }
}

/** the sky breaking open: fissures running out from the eclipse, green light behind them */
function rifts(g, cx, cy, r, w, rnd) {
  const crack = (x, y, angle, length, width) => {
    const steps = 9
    for (let i = 0; i < steps; i++) {
      const a = angle + (i % 2 ? 1 : -1) * (0.25 + rnd() * 0.55)
      const nx = x + Math.cos(a) * (length / steps)
      const ny = y + Math.sin(a) * (length / steps) * 0.8
      const thick = width * (1 - i / steps)
      g.strokeStyle = 'rgba(47,224,122,0.2)'
      g.lineWidth = thick * 5 + 2
      line(g, [[x, y], [nx, ny]])
      g.strokeStyle = 'rgba(196,255,222,0.85)'
      g.lineWidth = thick + 0.4
      line(g, [[x, y], [nx, ny]])
      if (width > 2 && (i === 3 || i === 6)) crack(nx, ny, angle + (i === 3 ? -0.8 : 0.8), length * 0.3, width * 0.45)
      x = nx
      y = ny
    }
  }
  for (const [a, reach, width] of [[-3.0, 0.44, 3.4], [-2.5, 0.36, 2.6], [-1.95, 0.2, 2.2], [-1.2, 0.22, 2.2], [-0.62, 0.38, 2.8], [-0.12, 0.46, 3.4]]) {
    crack(cx + Math.cos(a) * r, cy + Math.sin(a) * r, a, w * reach, width)
  }
}

/** broken pieces of another world, hanging in the air */
function wreckage(w, top, forkY, narrow, rnd) {
  return Array.from({ length: narrow ? 14 : 30 }, (_, i) => {
    const side = i % 2 ? 1 : -1
    const size = (narrow ? 3 : 5) + rnd() ** 2 * (narrow ? 10 : 22)
    const corners = 4 + (i % 3)
    return {
      x: w / 2 + side * w * (0.14 + rnd() * 0.34),
      y: top + rnd() * (forkY - top) * 1.05,
      spin: (rnd() - 0.5) * 0.35,
      turn: rnd() * 6.28,
      bob: 4 + rnd() * 10,
      phase: rnd() * 6.28,
      shape: Array.from({ length: corners }, (_, c) => {
        const a = (c / corners) * Math.PI * 2
        const far = size * (0.45 + rnd() * 0.75)
        return [Math.cos(a) * far, Math.sin(a) * far * 0.7]
      }),
    }
  })
}

function shard(g, { x, y, shape, turn, spin, bob, phase }, t) {
  const a = turn + t * spin
  const cos = Math.cos(a)
  const sin = Math.sin(a)
  const up = Math.sin(t * 0.7 + phase) * bob
  g.beginPath()
  shape.forEach(([px, py], i) => {
    const qx = x + px * cos - py * sin
    const qy = y + up + px * sin + py * cos
    if (i) g.lineTo(qx, qy)
    else g.moveTo(qx, qy)
  })
  g.closePath()
  g.fillStyle = '#07120d'
  g.fill()
  g.strokeStyle = 'rgba(96,255,160,0.6)'
  g.lineWidth = 1.1
  g.stroke()
}

/** the iron bands clamped round the trunk */
function bands(g, trunk, width) {
  for (const i of [2, 4]) {
    const [x, y] = trunk[i]
    const half = width * 0.72
    const tall = Math.max(7, width * 0.26)
    g.fillStyle = '#0b120f'
    g.strokeStyle = 'rgba(232,192,108,0.7)'
    g.lineWidth = 1.2
    g.beginPath()
    g.moveTo(x - half, y - tall / 2)
    g.lineTo(x + half, y - tall / 2)
    g.lineTo(x + half + 5, y)
    g.lineTo(x + half, y + tall / 2)
    g.lineTo(x - half, y + tall / 2)
    g.lineTo(x - half - 5, y)
    g.closePath()
    g.fill()
    g.stroke()
    g.fillStyle = 'rgba(246,212,138,0.9)'
    for (const dx of [-0.66, 0, 0.66]) {
      g.beginPath()
      g.arc(x + dx * half, y, 1.7, 0, Math.PI * 2)
      g.fill()
    }
  }
}

export default function WorldTree() {
  const still = useRef(null)
  const moving = useRef(null)

  useEffect(() => {
    const base = still.current
    const live = moving.current
    const hero = base.closest('.hero')
    const b = base.getContext('2d')
    const g = live.getContext('2d')
    let green = orb('47,224,122')
    let gold = orb('240,196,104')

    const box = { w: 0, h: 0, dpr: 1, at: 0, forkY: 0 }
    let tree = null
    let lights = []
    let embers = []
    let debris = []
    let bolt = null
    let next = 2.8
    let t = 0
    let burst = 0 // set by a tap: light races up the branches, then settles

    const build = () => {
      const w = hero.clientWidth
      const h = hero.clientHeight
      // the crown sits above the name, wherever the name is now
      const r = hero.querySelector('.hero__title')?.getBoundingClientRect()
      if (!w || !h || !r?.height) return
      const narrow = w < 640
      const forkY = Math.round(Math.max(h * 0.34, r.top - hero.getBoundingClientRect().top + r.height * 0.12))
      if (w === box.w && h === box.h && Math.abs(forkY - box.forkY) < 6) return
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      Object.assign(box, { w, h, dpr, forkY })
      base.width = live.width = Math.round(w * dpr)
      base.height = live.height = Math.round(h * dpr)
      tree = grow(w, h, forkY, narrow)
      b.setTransform(dpr, 0, 0, dpr, 0, 0)
      b.lineCap = 'round'
      b.lineJoin = 'miter'
      const sun = [w / 2, tree.top + (forkY - tree.top) * 0.48, Math.min(w * 0.25, (forkY - tree.top) * 0.48)]
      storm(b, w, forkY * 0.55, tree.rnd)
      rifts(b, ...sun, w, tree.rnd)
      eclipse(b, ...sun)
      debris = wreckage(w, tree.top, forkY, narrow, tree.rnd)
      tree.wood.forEach((limb, i) => braid(b, limb, i))
      b.globalCompositeOperation = 'source-over'
      bands(b, tree.trunk, narrow ? 20 : 40)
      b.globalCompositeOperation = 'lighter'
      tree.tips.forEach(([x, y], i) => {
        if (i % 3) return
        b.drawImage(i % 4 ? green : gold, x - 6, y - 6, 12, 12)
      })
      lights = Array.from({ length: narrow ? 30 : 64 }, (_, i) => ({ route: (i * 29) % tree.routes.length, at: (i * 0.618) % 1, v: 0.07 + ((i * 7) % 10) / 120, size: 3 + (i % 4) * 1.4 }))
      embers = Array.from({ length: narrow ? 26 : 60 }, (_, i) => ({ tip: (i * 17) % tree.tips.length, at: (i * 0.618) % 1, v: 0.12 + ((i * 3) % 7) / 40, size: 1.6 + (i % 3) }))
      bolt = null
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.clearRect(0, 0, live.width, live.height)
    }

    /** a strike out of the storm: down into one timeline (the one nearest `at`, if given) and along it to the root */
    const strike = (at) => {
      if (!tree) return
      let route = tree.routes[Math.floor(Math.random() * tree.routes.length)]
      if (at) {
        const far = (r) => Math.hypot(r[r.length - 1][0] - at[0], r[r.length - 1][1] - at[1])
        route = tree.routes.reduce((best, r) => (far(r) < far(best) ? r : best))
      }
      const [tx, ty] = route[route.length - 1]
      const from = tx + (Math.random() - 0.5) * 160
      const pts = Array.from({ length: 6 }, (_, i) => [from + (tx - from) * (i / 6) + (i ? (Math.random() - 0.5) * 46 : 0), ty * (i / 6)])
      for (let i = route.length - 1; i > 0; i--) {
        const [ax, ay] = route[i]
        const [bx, by] = route[i - 1]
        pts.push([ax, ay], [(ax + bx) / 2 + (Math.random() - 0.5) * 26, (ay + by) / 2 + (Math.random() - 0.5) * 26])
      }
      pts.push(route[0])
      bolt = { pts, age: 0 }
    }

    const stop = ticker.add((dt) => {
      if (store.sc > 0.9 && tree) return
      const now = performance.now()
      if (now - box.at > 700) {
        box.at = now
        build()
      }
      if (!tree || calm()) return
      dt = Math.max(0, dt)
      t += dt
      burst = Math.max(0, burst - dt * 1.2)
      // the whole tree leans a little toward the pointer
      const lean = `${(store.ptr.sx * 0.7).toFixed(2)}deg`
      base.style.rotate = live.style.rotate = lean
      const { w, h, dpr } = box
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, w, h)
      if (t < 1.8) return // the tree is still growing up
      for (const d of debris) shard(g, d, t)
      g.globalCompositeOperation = 'lighter'
      if (store.ptr.on) touchBranches()
      for (const l of lights) {
        const moved = l.at + dt * l.v * (1 + burst * 5)
        if (moved >= 1) l.route = (l.route + 13) % tree.routes.length
        l.at = moved % 1
        const route = tree.routes[l.route]
        const f = l.at * (route.length - 1)
        const i = Math.floor(f)
        const [ax, ay] = route[i]
        const [bx, by] = route[Math.min(route.length - 1, i + 1)]
        const size = l.size * (1 + burst * 1.4)
        g.drawImage(green, ax + (bx - ax) * (f - i) - size, ay + (by - ay) * (f - i) - size, size * 2, size * 2)
      }
      // the ends of the timelines burning away
      for (const e of embers) {
        e.at = (e.at + dt * e.v) % 1
        const [x, y] = tree.tips[e.tip]
        g.globalAlpha = (1 - e.at) * 0.9
        const s = e.size * (1 - e.at * 0.5) * 1.8
        g.drawImage(e.tip % 3 ? green : gold, x + Math.sin(e.at * 7 + e.tip) * 9 - s, y - e.at * 70 - s, s * 2, s * 2)
      }
      g.globalAlpha = 1

      next -= dt
      if (next <= 0) {
        next = 1.5 + Math.random() * 2.2
        strike()
      }
      if (bolt) {
        bolt.age += dt
        if (bolt.age > 0.5) bolt = null
        else {
          const flick = bolt.age < 0.08 || (bolt.age > 0.14 && bolt.age < 0.24) ? 1 : 0.35 * (1 - bolt.age * 2)
          g.globalAlpha = Math.max(0, flick)
          g.fillStyle = 'rgba(96,255,160,0.07)' // the whole sky lights for an instant, faintly
          g.fillRect(0, 0, w, h)
          g.lineJoin = 'miter'
          g.strokeStyle = 'rgba(47,224,122,0.35)'
          g.lineWidth = 12
          line(g, bolt.pts)
          g.strokeStyle = '#dcffea'
          g.lineWidth = 2.4
          line(g, bolt.pts)
          g.globalAlpha = 1
        }
      }
      g.globalCompositeOperation = 'source-over'
    })

    /** branches near the mouse light up, and their tips swell */
    const touchBranches = () => {
      const r = hero.getBoundingClientRect()
      const x = store.ptr.px - r.left
      const y = store.ptr.py - r.top
      const reach = Math.max(130, box.w * 0.21)
      g.lineJoin = 'round'
      for (const { pts, width } of tree.wood) {
        const [mx, my] = pts[pts.length >> 1]
        const near = 1 - Math.hypot(mx - x, my - y) / reach
        if (near <= 0 || width > 16) continue
        g.globalAlpha = near
        g.strokeStyle = 'rgba(96,255,160,0.65)'
        g.lineWidth = 10
        line(g, pts)
        g.strokeStyle = '#e6fff1'
        g.lineWidth = 1.6
        line(g, pts)
      }
      for (const [tx, ty] of tree.tips) {
        const near = 1 - Math.hypot(tx - x, ty - y) / reach
        if (near <= 0) continue
        g.globalAlpha = near
        const size = 8 + near * 20
        g.drawImage(gold, tx - size, ty - size, size * 2, size * 2)
      }
      g.globalAlpha = 1
    }

    // a click or tap strikes the nearest branch and sends the light racing
    const hit = (e) => {
      if (!tree || calm()) return
      const r = hero.getBoundingClientRect()
      burst = 1
      next = 1.5 + Math.random() * 2.2
      strike([e.clientX - r.left, e.clientY - r.top])
    }
    const again = () => { box.w = 0; box.at = 0 }
    const offTheme = onTheme(() => { green = orb('47,224,122'); gold = orb('240,196,104'); again() }) // repaint the tree in the new colours
    hero.addEventListener('pointerdown', hit, { passive: true })
    window.addEventListener('resize', again)
    document.fonts?.ready.then(again)
    return () => {
      stop()
      hero.removeEventListener('pointerdown', hit)
      window.removeEventListener('resize', again)
      offTheme()
    }
  }, [])

  return (
    <>
      <canvas className="ytree ytree--still" ref={still} aria-hidden="true" />
      <canvas className="ytree" ref={moving} aria-hidden="true" />
    </>
  )
}
