/* The film, drawn frame by frame on one canvas. render(t) draws the picture at t seconds.
 * Footage comes from the recordings of the real website; everything else (the signal, the lattice, the rings,
 * the type) is drawn here. Timing and framing live in timeline.json. */

const V = new URLSearchParams(location.search).get('fmt') !== 'landscape'
const W = V ? 1080 : 1920
const H = V ? 1920 : 1080
const DESK = V ? 'tall' : 'land'

const canvas = document.getElementById('c')
canvas.width = W
canvas.height = H
const main = canvas.getContext('2d')
const layer = () => {
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  return c
}
const layerA = layer()
const layerB = layer()
const tiny = document.createElement('canvas')
tiny.width = W / 16
tiny.height = H / 16

let TL, CFG, mark

/* ── small maths ── */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const lerp = (a, b, t) => a + (b - a) * t
const span = (t, a, b) => clamp((t - a) / (b - a))
const io = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2)
const out = (x) => 1 - (1 - x) ** 3
const expo = (x) => (x >= 1 ? 1 : 1 - 2 ** (-10 * x))
const rand = (i, k = 0) => {
  const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453
  return s - Math.floor(s)
}
const RED = [255, 77, 99]
const BLUE = [63, 162, 255]
const CYAN = [143, 233, 255]
const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]

/* ── type ── */
const FAMILY = { display: 'PromoDisplay', body: 'PromoBody', mono: 'PromoMono' }
function setFont(g, { size, family = 'display', weight = 800, spacing = 0 }) {
  g.font = `${weight} ${size}px ${FAMILY[family]}`
  g.fontStretch = family === 'display' ? 'condensed' : 'normal'
  g.letterSpacing = `${spacing}px`
}
function fitSize(g, str, o) {
  setFont(g, o)
  const w = g.measureText(str).width
  return w > o.maxW ? o.size * (o.maxW / w) : o.size
}
function text(g, str, x, y, o) {
  const size = o.maxW ? fitSize(g, str, o) : o.size
  g.save()
  setFont(g, { ...o, size })
  g.globalAlpha *= o.alpha ?? 1
  g.textAlign = o.align || 'center'
  g.textBaseline = 'alphabetic'
  if (o.glow) {
    g.shadowColor = o.glow
    g.shadowBlur = size * 0.35
  }
  g.fillStyle = o.color || '#F4F7FF'
  // the trailing letter space would otherwise push centred text off centre
  const nudge = (o.align || 'center') === 'center' ? (o.spacing || 0) / 2 : 0
  g.fillText(str, x + nudge, y)
  g.restore()
  return size
}
/* a line that rises out of a mask, and leaves upward */
function riseText(g, str, x, y, o, p, leave = 0) {
  if (p <= 0 || leave >= 1) return
  const size = o.maxW ? fitSize(g, str, o) : o.size
  g.save()
  g.beginPath()
  g.rect(0, y - size * 1.05, W, size * 1.38)
  g.clip()
  const dy = (1 - expo(p)) * size * 1.15 - io(leave) * size * 0.45
  text(g, str, x, y + dy, { ...o, size, maxW: 0, alpha: (o.alpha ?? 1) * (1 - leave) })
  g.restore()
}

/* ── backdrop ── */
function backdrop(g, t, glow = 1) {
  g.fillStyle = '#05071A'
  g.fillRect(0, 0, W, H)
  if (glow <= 0) return
  for (const [c, x, y, r] of [
    [[192, 18, 28], W * 0.08 + Math.sin(t * 0.23) * 40, H * 0.82, Math.max(W, H) * 0.55],
    [[24, 74, 190], W * 0.92 + Math.cos(t * 0.19) * 40, H * 0.14, Math.max(W, H) * 0.55],
  ]) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r)
    gr.addColorStop(0, rgb(c, 0.2 * glow))
    gr.addColorStop(1, rgb(c, 0))
    g.fillStyle = gr
    g.fillRect(0, 0, W, H)
  }
}
function dust(g, t, alpha = 1, count = 150) {
  g.save()
  g.globalCompositeOperation = 'lighter'
  for (let i = 0; i < count; i++) {
    const depth = 0.25 + rand(i, 1) * 0.75
    const x = (rand(i, 2) * W + t * 7 * depth) % W
    const y = (rand(i, 3) * H - t * 11 * depth + H * 40) % H
    g.fillStyle = rgb(mix(CYAN, [255, 255, 255], rand(i, 4)), alpha * depth * 0.32 * (0.6 + 0.4 * Math.sin(t * 1.7 + i)))
    g.beginPath()
    g.arc(x, y, depth * 2.1, 0, 7)
    g.fill()
  }
  g.restore()
}
const sprites = new Map()
function glowDot(g, x, y, r, c, a = 1) {
  const key = c.join()
  if (!sprites.has(key)) {
    const s = document.createElement('canvas')
    s.width = s.height = 128
    const k = s.getContext('2d')
    const gr = k.createRadialGradient(64, 64, 0, 64, 64, 64)
    gr.addColorStop(0, 'rgba(255,255,255,1)')
    gr.addColorStop(0.12, rgb(c, 0.95))
    gr.addColorStop(0.45, rgb(c, 0.22))
    gr.addColorStop(1, rgb(c, 0))
    k.fillStyle = gr
    k.fillRect(0, 0, 128, 128)
    sprites.set(key, s)
  }
  g.globalAlpha = clamp(a)
  g.drawImage(sprites.get(key), x - r, y - r, r * 2, r * 2)
  g.globalAlpha = 1
}

/* ── the lattice: a subdivided icosahedron that lights up outward from one signal ── */
const LAT = (() => {
  const p = (1 + Math.sqrt(5)) / 2
  let verts = [[-1, p, 0], [1, p, 0], [-1, -p, 0], [1, -p, 0], [0, -1, p], [0, 1, p], [0, -1, -p], [0, 1, -p], [p, 0, -1], [p, 0, 1], [-p, 0, -1], [-p, 0, 1]]
  const norm = (v) => {
    const l = Math.hypot(...v)
    return v.map((x) => x / l)
  }
  verts = verts.map(norm)
  let faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]
  for (let n = 0; n < 2; n++) {
    const cache = new Map()
    const half = (a, b) => {
      const k = a < b ? `${a},${b}` : `${b},${a}`
      if (!cache.has(k)) {
        cache.set(k, verts.length)
        verts.push(norm(verts[a].map((x, i) => (x + verts[b][i]) / 2)))
      }
      return cache.get(k)
    }
    faces = faces.flatMap(([a, b, c]) => {
      const ab = half(a, b)
      const bc = half(b, c)
      const ca = half(c, a)
      return [[a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]]
    })
  }
  const edges = new Map()
  for (const f of faces) for (let i = 0; i < 3; i++) {
    const [a, b] = [f[i], f[(i + 1) % 3]].sort((x, y) => x - y)
    edges.set(`${a},${b}`, [a, b])
  }
  const list = [...edges.values()]
  let start = 0
  verts.forEach((v, i) => {
    if (-v[0] + v[2] + v[1] * 0.4 > -verts[start][0] + verts[start][2] + verts[start][1] * 0.4) start = i
  })
  const depth = new Array(verts.length).fill(1e9)
  depth[start] = 0
  for (let pass = 0; pass < 30; pass++) for (const [a, b] of list) {
    depth[a] = Math.min(depth[a], depth[b] + 1)
    depth[b] = Math.min(depth[b], depth[a] + 1)
  }
  return { verts, edges: list, depth, start }
})()

function project([x, y, z], yaw, pitch, R, cx, cy) {
  const x1 = x * Math.cos(yaw) + z * Math.sin(yaw)
  const z1 = -x * Math.sin(yaw) + z * Math.cos(yaw)
  const y1 = y * Math.cos(pitch) - z1 * Math.sin(pitch)
  const z2 = y * Math.sin(pitch) + z1 * Math.cos(pitch)
  const k = 3.4 / (3.4 - z2)
  return [cx + x1 * R * k, cy + y1 * R * k, z2, k]
}

function lattice(g, t, { cx, cy, R, yaw, pitch = 0.35, grow = 99, alpha = 1 }) {
  const P = LAT.verts.map((v) => project(v, yaw, pitch, R, cx, cy))
  g.save()
  g.globalCompositeOperation = 'lighter'
  g.lineCap = 'round'
  for (const [a, b] of LAT.edges) {
    const da = Math.min(LAT.depth[a], LAT.depth[b])
    const k = clamp(grow - da)
    if (k <= 0) continue
    const [from, to] = LAT.depth[a] <= LAT.depth[b] ? [a, b] : [b, a]
    const x = lerp(P[from][0], P[to][0], out(k))
    const y = lerp(P[from][1], P[to][1], out(k))
    const front = clamp((P[a][2] + P[b][2]) / 4 + 0.55)
    const c = mix(RED, BLUE, clamp((LAT.verts[a][0] + LAT.verts[b][0]) / 2 + 0.5))
    const fresh = clamp(1 - (grow - da - 1) / 2.5)
    g.strokeStyle = rgb(mix(c, [255, 255, 255], fresh * 0.6), alpha * (0.1 + front * 0.55 + fresh * 0.35))
    g.lineWidth = 0.8 + front * 1.6
    g.beginPath()
    g.moveTo(P[from][0], P[from][1])
    g.lineTo(x, y)
    g.stroke()
  }
  LAT.verts.forEach((v, i) => {
    if (grow - LAT.depth[i] < 0.6) return
    const front = clamp(P[i][2] / 2 + 0.55)
    glowDot(g, P[i][0], P[i][1], (6 + front * 11) * P[i][3], mix(RED, BLUE, clamp(v[0] + 0.5)), alpha * (0.2 + front * 0.6))
  })
  g.restore()
  return P
}

/* two interlocking rings, one per universe: an echo of the portal on the site */
function ringPoint(i, n, t, R, cx, cy) {
  const k = i % 2
  const a = (Math.floor(i / 2) / (n / 2)) * Math.PI * 2 + t * (k ? -0.7 : 0.7)
  const tilt = k ? -1.05 : 1.05
  const p = [Math.cos(a) * 1.3, Math.sin(a) * 1.3 * Math.cos(tilt), Math.sin(a) * 1.3 * Math.sin(tilt)]
  return project(p, (k ? -0.5 : 0.5) + Math.sin(t * 0.5) * 0.25, 0.28, R, cx, cy)
}
function rings(g, t, R, cx, cy, alpha) {
  g.save()
  g.globalCompositeOperation = 'lighter'
  const n = 220
  for (let k = 0; k < 2; k++) {
    g.strokeStyle = rgb(k ? BLUE : RED, 0.5 * alpha)
    g.lineWidth = 2
    g.beginPath()
    for (let i = 0; i <= n / 2; i++) {
      const p = ringPoint(i * 2 + k, n, t, R, cx, cy)
      i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])
    }
    g.stroke()
  }
  for (let i = 0; i < n; i += 3) {
    const p = ringPoint(i, n, t, R, cx, cy)
    glowDot(g, p[0], p[1], (7 + rand(i) * 9) * p[3], i % 2 ? BLUE : RED, alpha * 0.8)
  }
  g.restore()
}

/* ── the name ── */
let wordPoints = []
const WORD = V ? { x: W / 2, y: H * 0.5 + 88, size: 330, maxW: 940 } : { x: W / 2, y: H * 0.5 + 115, size: 440, maxW: 1400 }
function sampleWord() {
  const c = layer()
  const g = c.getContext('2d', { willReadFrequently: true })
  text(g, TL.text.name, WORD.x, WORD.y, { size: WORD.size, maxW: WORD.maxW, color: '#fff' })
  const data = g.getImageData(0, 0, W, H).data
  const step = V ? 8 : 10
  for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) {
    if (data[(y * W + x) * 4 + 3] > 140) wordPoints.push([x, y])
  }
}
function wordmark(g, x, y, size, maxW, alpha, glow = 1) {
  const s = fitSize(g, TL.text.name, { size, maxW })
  const grad = g.createLinearGradient(0, y - s * 0.72, 0, y)
  grad.addColorStop(0, '#FFFFFF')
  grad.addColorStop(1, '#C3D2FF')
  text(g, TL.text.name, x, y, { size: s, color: grad, alpha, glow: rgb([120, 160, 255], 0.55 * glow) })
}
function drawMark(g, x, y, size, alpha) {
  if (alpha <= 0) return
  g.save()
  g.globalAlpha = alpha
  g.shadowColor = rgb(CYAN, 0.6)
  g.shadowBlur = size * 0.25
  g.drawImage(mark, x - size / 2, y - size / 2, size, size)
  g.restore()
}

/* ═════════ 0 – 15 s: the unknown, then the reveal ═════════ */
function intro(g, t) {
  const c = TL.cues
  backdrop(g, t, lerp(0.75, 1.1, span(t, 0, 6)))
  dust(g, t, 1)
  const cx = W / 2
  const cy = V ? H * 0.44 : H * 0.4
  const base = V ? 390 : 280

  // S1 and the start of S2: the signal, then the lattice it lights
  const R = base * lerp(0.86, 1.14, io(span(t, 1.4, 7.5)))
  const yaw = 0.55 + t * 0.13
  const startP = project(LAT.verts[LAT.start], yaw, 0.35, R, cx, cy)
  const morph = io(span(t, 7.3, 9.1))
  // the whole form is faintly there from the first frame; the signal then lights it
  if (t < 6) lattice(g, t, { cx, cy, R, yaw, alpha: 0.34 * (1 - span(t, 3, 6)) })
  if (t > c.lattice && morph < 1) lattice(g, t, { cx, cy, R, yaw, grow: (t - c.lattice) / 0.42, alpha: 1 - morph })

  g.save()
  g.globalCompositeOperation = 'lighter'
  if (t >= c.signal && t < 8) {
    const a = 1 - span(t, 7.2, 8)
    const flicker = t < 1.2 ? 0.82 + 0.18 * Math.cos(t * 17) ** 2 : 1
    // a wide bloom on the opening frames, settling into the point of light
    const bloom = 1 - out(span(t, 0, 1.6))
    glowDot(g, startP[0], startP[1], 130 + 330 * bloom, CYAN, a * (0.4 + 0.5 * bloom))
    glowDot(g, startP[0], startP[1], 82 + 16 * Math.sin(t * 5), CYAN, a * flicker)
    for (const at of [c.signal - 0.35, c.signal + 0.6, c.question[0], c.question[1]]) {
      const p = span(t, at, at + 1.6)
      if (p > 0 && p < 1) {
        g.strokeStyle = rgb(CYAN, (1 - p) * 0.85)
        g.lineWidth = 3
        g.beginPath()
        g.arc(startP[0], startP[1], out(p) * (V ? 420 : 380), 0, 7)
        g.stroke()
      }
    }
  }
  g.restore()

  // the lattice's points fly out into the two rings
  if (morph > 0 && morph < 1) {
    g.save()
    g.globalCompositeOperation = 'lighter'
    LAT.verts.forEach((v, i) => {
      const k = io(clamp(morph * 1.35 - rand(i) * 0.35))
      const a = project(v, yaw, 0.35, R, cx, cy)
      const b = ringPoint(i, LAT.verts.length, t, base, cx, cy)
      glowDot(g, lerp(a[0], b[0], k), lerp(a[1], b[1], k), 14, i % 2 ? BLUE : RED, 0.75)
    })
    g.restore()
  }

  // the rings, then their fall to the centre just before the hit
  const fall = io(span(t, 11.7, c.reveal))
  if (t > 8.2 && t < c.reveal) rings(g, t + fall * 2.2, base * lerp(1, 0.04, fall), cx, cy, span(t, 8.2, 9.2))
  if (fall > 0 && t < c.reveal) glowDot(g, cx, cy, 30 + fall * 230, CYAN, fall)

  // words
  const q = TL.text.question
  const qy = V ? H * 0.75 : H * 0.89
  c.question.forEach((at, i) => {
    riseText(g, q[i], W / 2, qy + i * (V ? 92 : 0) - (V ? 0 : (1 - i) * 82), { size: V ? 100 : 84, weight: 700, spacing: 3, maxW: W - 120 }, span(t, at, at + 0.8), span(t, 7.0, 7.45))
  })
  c.verbs.forEach((at, i) => {
    const next = c.verbs[i + 1] ?? c.reveal - 0.55
    if (t < at || t > next + 0.05) return
    const p = span(t, at, at + 0.55)
    g.save()
    g.translate(cx, cy)
    const s = lerp(1.12, 1, expo(p)) + (t - at) * 0.03
    g.scale(s, s)
    text(g, TL.text.verbs[i], 0, 62, { size: V ? 200 : 190, maxW: W - 160, spacing: lerp(26, 2, expo(p)), alpha: p * 3 * (1 - span(t, next - 0.14, next)), glow: rgb(i % 2 ? BLUE : RED, 0.7) })
    g.restore()
  })

  if (t >= c.reveal) reveal(g, t, cx, cy)
}

function reveal(g, t, cx, cy) {
  const at = TL.cues.reveal
  const solid = span(t, at + 0.5, at + 1.15)
  g.save()
  g.globalCompositeOperation = 'lighter'
  if (solid < 1) {
    wordPoints.forEach(([x, y], i) => {
      const k = expo(clamp((t - at - rand(i, 5) * 0.14) / 0.75))
      if (k <= 0) return
      const swirl = (1 - k) * (0.6 + rand(i, 6) * 1.6)
      const dx = x - cx
      const dy = y - cy
      const px = cx + (dx * Math.cos(swirl) - dy * Math.sin(swirl)) * k
      const py = cy + (dx * Math.sin(swirl) + dy * Math.cos(swirl)) * k
      glowDot(g, px, py, 7 + (1 - k) * 8, x < W / 2 ? mix(RED, CYAN, 0.45) : mix(BLUE, CYAN, 0.45), (1 - solid) * 0.9)
    })
  }
  // shock ring and flash
  const s = span(t, at, at + 0.9)
  if (s < 1) {
    g.strokeStyle = rgb(CYAN, (1 - s) * 0.8)
    g.lineWidth = 3 + (1 - s) * 10
    g.beginPath()
    g.arc(cx, cy, out(s) * Math.hypot(W, H) * 0.55, 0, 7)
    g.stroke()
    const f = (1 - span(t, at, at + 0.45)) ** 2
    g.fillStyle = `rgba(190,215,255,${f * 0.55})`
    g.fillRect(0, 0, W, H)
  }
  g.restore()
  const breathe = 1 + (t - at) * 0.012
  g.save()
  g.translate(W / 2, WORD.y - (V ? 90 : 115))
  g.scale(breathe, breathe)
  g.translate(-W / 2, -(WORD.y - (V ? 90 : 115)))
  wordmark(g, WORD.x, WORD.y, WORD.size, WORD.maxW, solid)
  g.restore()
  drawMark(g, W / 2, V ? H * 0.34 : H * 0.23, V ? 150 : 130, span(t, at + 0.9, at + 1.5))
  riseText(g, `${TL.text.department}  ·  ${TL.text.college}`, W / 2, V ? H * 0.63 : H * 0.76, { size: V ? 38 : 34, family: 'mono', weight: 500, spacing: 8, color: '#B9C6F5', maxW: W - 140 }, span(t, at + 1.1, at + 1.8))
}

/* ═════════ 15 – 67.5 s: the website itself ═════════ */
const frames = new Map()
const frameKey = (fmt, shot, i) => `${fmt}/${shot}/f_${String(i).padStart(4, '0')}.jpg`
const sourceOf = (clip) => (clip.phone ? 'phone' : TL.camera[DESK][clip.shot].source || DESK)
function clipFrame(clip, t) {
  const fmt = sourceOf(clip)
  const n = CFG.counts[`${fmt}/${clip.shot}`]
  const i = clamp(Math.round((t - clip.start + clip.in) * TL.fps), 0, n - 1)
  return frameKey(fmt, clip.shot, i)
}

function camera(shot, rel) {
  const set = TL.camera[DESK][shot]
  const keys = set.keys
  let a = keys[0]
  let b = keys[0]
  for (const k of keys) {
    if (k[0] <= rel) a = k
    b = k
    if (k[0] > rel) break
  }
  const p = a === b ? 0 : io(span(rel, a[0], b[0]))
  return { cx: lerp(a[1], b[1], p), cy: lerp(a[2], b[2], p), zoom: lerp(a[3], b[3], p), rect: set.rect || 'full' }
}
const RECTS = {
  full: { x: 0, y: 0, w: W, h: H, r: 0 },
  tall: { x: 0, y: 380, w: W, h: 1200, r: 0 },
  window: { x: 24, y: 560, w: W - 48, h: (W - 48) * 0.75, r: 26 },
}

/* place a footage frame in a rectangle, seen through the camera; returns the mapping used */
function footage(g, bmp, rect, cam) {
  const s = Math.max(rect.w / bmp.width, rect.h / bmp.height) * cam.zoom
  const sw = rect.w / s
  const sh = rect.h / s
  const sx = clamp(cam.cx * bmp.width - sw / 2, 0, bmp.width - sw)
  const sy = clamp(cam.cy * bmp.height - sh / 2, 0, bmp.height - sh)
  g.drawImage(bmp, sx, sy, sw, sh, rect.x, rect.y, rect.w, rect.h)
  return (nx, ny) => [rect.x + (nx * bmp.width - sx) * s, rect.y + (ny * bmp.height - sy) * s]
}

function blurredBackdrop(g, bmp, dim) {
  const k = tiny.getContext('2d')
  const s = Math.max(tiny.width / bmp.width, tiny.height / bmp.height)
  k.filter = 'blur(2px)'
  k.drawImage(bmp, (tiny.width - bmp.width * s) / 2, (tiny.height - bmp.height * s) / 2, bmp.width * s, bmp.height * s)
  g.imageSmoothingQuality = 'high'
  g.drawImage(tiny, -20, -20, W + 40, H + 40)
  g.fillStyle = `rgba(5,7,26,${dim})`
  g.fillRect(0, 0, W, H)
}

function scrim(g, y0, y1, a) {
  const gr = g.createLinearGradient(0, y0, 0, y1)
  gr.addColorStop(0, `rgba(5,7,26,${a})`)
  gr.addColorStop(1, 'rgba(5,7,26,0)')
  g.fillStyle = gr
  g.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0))
}

function clickRings(g, clip, t, map, scale) {
  for (const e of CFG.events[sourceOf(clip)]?.[clip.shot] || []) {
    const d = t - (clip.start + e.t - clip.in)
    if (d < -0.3 || d > 0.6) continue
    const [x, y] = map(e.x, e.y)
    g.save()
    if (e.type === 'tap') {
      // a fingertip: arrives, presses, leaves
      const a = span(d, -0.3, -0.1) * (1 - span(d, 0.18, 0.45))
      const r = 34 * scale * (d < 0 ? lerp(1.35, 1, span(d, -0.3, 0)) : 1 - 0.18 * (1 - span(d, 0, 0.2)))
      g.fillStyle = `rgba(255,255,255,${0.34 * a})`
      g.strokeStyle = `rgba(255,255,255,${0.9 * a})`
      g.lineWidth = 3 * scale
      g.beginPath()
      g.arc(x, y, r, 0, 7)
      g.fill()
      g.stroke()
    }
    const p = span(d, 0, 0.55)
    if (p > 0 && p < 1) {
      g.strokeStyle = rgb(CYAN, (1 - p) * 0.95)
      g.lineWidth = 4 * scale * (1 - p * 0.6)
      g.beginPath()
      g.arc(x, y, (18 + out(p) * 80) * scale, 0, 7)
      g.stroke()
    }
    g.restore()
  }
}

function desktopScene(g, t, clip) {
  const bmp = frames.get(clipFrame(clip, t))
  const rel = t - clip.start
  const cam = camera(clip.shot, rel)
  const rect = RECTS[cam.rect]
  if (cam.rect === 'full') {
    g.fillStyle = '#05071A'
    g.fillRect(0, 0, W, H)
  } else blurredBackdrop(g, bmp, 0.66)
  g.save()
  if (cam.rect === 'window') {
    g.shadowColor = 'rgba(63,120,255,.45)'
    g.shadowBlur = 90
    g.fillStyle = '#070A1C'
    g.beginPath()
    g.roundRect(rect.x, rect.y, rect.w, rect.h, rect.r)
    g.fill()
    g.shadowBlur = 0
  }
  g.beginPath()
  g.roundRect(rect.x, rect.y, rect.w, rect.h, rect.r)
  g.clip()
  g.imageSmoothingQuality = 'high'
  const map = footage(g, bmp, rect, cam)
  clickRings(g, clip, t, map, V ? 1 : 1.1)
  g.restore()
  if (cam.rect === 'window') {
    g.strokeStyle = 'rgba(143,233,255,.34)'
    g.lineWidth = 2
    g.beginPath()
    g.roundRect(rect.x, rect.y, rect.w, rect.h, rect.r)
    g.stroke()
  }
  if (cam.rect === 'tall') {
    // melt the footage into the backdrop instead of boxing it
    scrim(g, rect.y - 2, rect.y + 130, 0.96)
    scrim(g, rect.y + rect.h + 2, rect.y + rect.h - 130, 0.96)
  }
}

/* ── phones ── */
const PHONE = V ? { x: (W - 700) / 2, y: 345, w: 700, h: 700 * (844 / 390) } : { x: 1120, y: 46, w: 988 * (390 / 844), h: 988 }

function phoneBody(g, r, alpha, paint) {
  const pad = r.w * 0.022
  const rad = r.w * 0.11
  g.save()
  g.globalAlpha = alpha
  g.shadowColor = 'rgba(40,90,255,.5)'
  g.shadowBlur = 110
  g.shadowOffsetX = 30
  g.fillStyle = '#0B0E1F'
  g.beginPath()
  g.roundRect(r.x - pad, r.y - pad, r.w + pad * 2, r.h + pad * 2, rad + pad)
  g.fill()
  g.shadowColor = 'rgba(255,60,90,.35)'
  g.shadowOffsetX = -30
  g.fill()
  g.shadowColor = 'transparent'
  const rim = g.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h)
  rim.addColorStop(0, 'rgba(255,150,165,.85)')
  rim.addColorStop(0.45, 'rgba(255,255,255,.16)')
  rim.addColorStop(1, 'rgba(130,190,255,.85)')
  g.strokeStyle = rim
  g.lineWidth = 2.5
  g.stroke()
  g.beginPath()
  g.roundRect(r.x, r.y, r.w, r.h, rad)
  g.clip()
  paint()
  g.restore()
}

function phoneScene(g, t, clip) {
  backdrop(g, t, 1.2)
  dust(g, t, 0.55, 90)
  const rel = t - clip.start
  const phones = TL.clips.filter((c) => c.phone)
  const prev = phones[phones.indexOf(clip) - 1]
  const float = Math.sin(t * 0.9) * 6
  const lead = { ...PHONE, y: PHONE.y + float }
  if (!V) {
    // a second, quieter screen behind: the same site, further down
    const other = frames.get(frameKey('phone', 'm_sched', CFG.counts['phone/m_sched'] - 1))
    const back = { x: 1610, y: 150 - float, w: 800 * (390 / 844), h: 800 }
    phoneBody(g, back, 0.34, () => g.drawImage(other, back.x, back.y, back.w, back.h))
  }
  phoneBody(g, lead, 1, () => {
    const bmp = frames.get(clipFrame(clip, t))
    const push = clip.enter === 'slide' && prev ? expo(span(rel, 0, 0.45)) : 1
    if (push < 1) {
      const old = frames.get(clipFrame(prev, clip.start))
      g.drawImage(old, lead.x - lead.w * 0.3 * push, lead.y, lead.w, lead.h)
      g.fillStyle = `rgba(0,0,0,${push * 0.5})`
      g.fillRect(lead.x, lead.y, lead.w, lead.h)
    }
    const x = lead.x + lead.w * (1 - push)
    g.imageSmoothingQuality = 'high'
    g.drawImage(bmp, x, lead.y, lead.w, lead.h)
    clickRings(g, clip, t, (nx, ny) => [x + nx * lead.w, lead.y + ny * lead.h], lead.w / 560)
  })
}

/* ── captions, over the footage ── */
const LABEL = { hero: 'THE HOME PAGE', lab: 'TIME LAB', core: 'NEURAL INDEX', dive: 'EVENT DIVE', about: 'THE ORIGIN', schedule: 'TIMELINE', work: 'WORKSHOPS', m_hero: 'ON A PHONE', m_menu: 'ON A PHONE', m_core: 'ON A PHONE', m_sched: 'ON A PHONE' }

function captions(g, t) {
  for (const clip of TL.clips) {
    const c = clip.caption
    if (!c || c.hide?.includes(V ? 'vertical' : 'landscape')) continue
    const local = t - clip.start - c.at
    if (local < 0 || local > c.for) continue
    const p = span(local, 0, 0.6)
    const leave = span(local, c.for - 0.3, c.for)
    if (V) {
      const cam = clip.phone ? null : TL.camera.tall[clip.shot]
      if (cam && cam.rect === 'full') scrim(g, 0, 620, 0.85 * (1 - leave))
      const y = clip.phone ? 262 : cam.captionY ?? (cam.rect === 'window' ? 440 : 300)
      riseText(g, c.text, W / 2, y, { size: 104, maxW: W - 120, spacing: 2, glow: 'rgba(5,7,26,.9)' }, p, leave)
    } else if (clip.phone) {
      const words = c.text.split(' ')
      const rows = words.length > 2 ? [words.slice(0, 2).join(' '), words.slice(2).join(' ')] : words
      rows.forEach((w, i) => riseText(g, w, 150, 520 + i * 165, { size: 180, align: 'left', maxW: 860 }, span(local, i * 0.1, 0.6 + i * 0.1), leave))
      riseText(g, 'THE SAME SITE, MADE FOR TOUCH', 156, 520 + rows.length * 165 - 40, { size: 26, family: 'mono', weight: 500, spacing: 6, align: 'left', color: '#8FE9FF' }, span(local, 0.3, 0.9), leave)
    } else {
      const gr = g.createRadialGradient(0, H, 0, 0, H, 900)
      gr.addColorStop(0, `rgba(5,7,26,${0.95 * (1 - leave) * p})`)
      gr.addColorStop(1, 'rgba(5,7,26,0)')
      g.fillStyle = gr
      g.fillRect(0, H - 900, 900, 900)
      riseText(g, c.text, 96, H - 110, { size: 116, align: 'left', maxW: 1000, spacing: 2 }, p, leave)
    }
  }
  // a quiet label under the framed footage in the vertical cut
  const clip = TL.clips.find((k) => !k.phone && t >= k.start && t < k.end)
  if (V && clip && TL.camera.tall[clip.shot].rect !== 'full') {
    const cam = TL.camera.tall[clip.shot]
    const y = cam.rect === 'window' ? RECTS.window.y + RECTS.window.h + 92 : 1650
    const a = span(t, clip.start + 0.25, clip.start + 0.7) * (1 - span(t, clip.end - 0.3, clip.end - 0.1))
    text(g, LABEL[clip.shot], W / 2, y, { size: 34, family: 'mono', weight: 500, spacing: 10, color: '#8FE9FF', alpha: a })
  }
}

/* ═════════ 67.5 – 80 s: identity, then the invitation ═════════ */
function outro(g, t) {
  const c = TL.cues
  const tx = TL.text
  backdrop(g, t, 1)
  dust(g, t, 0.8)
  const cx = W / 2
  const cy = V ? H * 0.43 : H * 0.47
  if (t < c.end) {
    const gather = io(span(t, c.mark - 0.5, c.mark + 0.2))
    const R = (V ? 440 : 420) * lerp(1.25, 1, out(span(t, 67.5, 69.5))) * (1 - gather * 0.92)
    lattice(g, t, { cx, cy, R, yaw: t * 0.12, grow: (t - 67.3) / 0.11, alpha: 0.42 * (1 - gather) })
    if (gather > 0 && gather < 1) glowDot(g, cx, cy, 60 + 200 * gather, CYAN, Math.sin(gather * Math.PI))
    tx.identity.forEach((line, i) => {
      const at = c.identity[i]
      const until = i ? c.mark - 0.45 : c.identity[1] - 0.1
      if (t < at || t > until) return
      const rows = V ? (i ? ['INTO WHAT', 'IS POSSIBLE.'] : ['BEYOND', 'WHAT EXISTS.']) : [line]
      rows.forEach((row, k) => {
        riseText(g, row, W / 2, cy + (k - (rows.length - 1) / 2) * (V ? 150 : 0) + 50, { size: V ? 160 : 156, maxW: W - 130, spacing: 2, glow: rgb(i ? BLUE : RED, 0.6) }, span(t, at + k * 0.1, at + 0.75 + k * 0.1), span(t, until - 0.35, until))
      })
    })
    if (t >= c.mark) {
      const p = span(t, c.mark, c.mark + 0.7)
      drawMark(g, cx, cy, (V ? 300 : 260) * lerp(1.25, 1, expo(p)), p)
      riseText(g, tx.name, cx, cy + (V ? 330 : 300), { size: V ? 190 : 180, maxW: W - 200 }, span(t, c.mark + 0.35, c.mark + 1.2))
    }
    return
  }

  // the invitation: everything settled within 1.5 s and then held
  const d = t - c.end
  g.save()
  g.globalAlpha = 0.34
  rings(g, t * 0.35, V ? 560 : 600, cx, V ? H * 0.4 : H * 0.45, 0.6)
  g.restore()
  const shade = g.createRadialGradient(cx, H / 2, 0, cx, H / 2, Math.max(W, H) * 0.55)
  shade.addColorStop(0, 'rgba(5,7,26,.72)')
  shade.addColorStop(1, 'rgba(5,7,26,0)')
  g.fillStyle = shade
  g.fillRect(0, 0, W, H)
  const at = (s) => span(d, s, s + 0.7)
  const L = V
    ? { mark: [430, 170], name: [720, 300], tag: [850, 56], dept: [1010, 38], college: [1072, 38], cta: [1240, 58], dates: [1400, 32], soon: [1466, 32] }
    : { mark: [128, 120], name: [446, 290], tag: [530, 52], dept: [622, 32], college: [622, 32], cta: [760, 52], dates: [890, 28], soon: [946, 28] }
  drawMark(g, cx, L.mark[0], L.mark[1], at(0))
  g.save()
  const settle = lerp(1.14, 1, expo(at(0.05)))
  g.translate(cx, L.name[0] - L.name[1] * 0.36)
  g.scale(settle, settle)
  g.translate(-cx, -(L.name[0] - L.name[1] * 0.36))
  wordmark(g, cx, L.name[0], L.name[1], W - (V ? 120 : 500), at(0.05))
  g.restore()
  riseText(g, tx.tagline, cx, L.tag[0], { size: L.tag[1], family: 'body', weight: 600, maxW: W - 110 }, at(0.25))
  const small = { family: 'mono', weight: 500, spacing: 7, color: '#B9C6F5', maxW: W - 120 }
  if (V) {
    riseText(g, tx.department, cx, L.dept[0], { ...small, size: L.dept[1] }, at(0.4))
    riseText(g, tx.college, cx, L.college[0], { ...small, size: L.college[1] }, at(0.48))
  } else riseText(g, `${tx.department}  ·  ${tx.college}`, cx, L.dept[0], { ...small, size: L.dept[1] }, at(0.4))

  const pill = at(0.65)
  if (pill > 0) {
    const size = fitSize(g, tx.cta, { size: L.cta[1], weight: 700, spacing: 4, maxW: W - 220 })
    setFont(g, { size, weight: 700, spacing: 4 })
    const w = g.measureText(tx.cta).width + size * 1.7
    const h = size * 1.9
    const y = L.cta[0] - size * 0.36 - h / 2
    g.save()
    g.globalAlpha = pill
    const border = g.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0)
    border.addColorStop(0, rgb(RED))
    border.addColorStop(1, rgb(BLUE))
    g.strokeStyle = border
    g.lineWidth = 4
    g.shadowColor = rgb(CYAN, 0.45 + 0.2 * Math.sin(d * 2.6))
    g.shadowBlur = 34
    g.fillStyle = 'rgba(9,14,44,.85)'
    g.beginPath()
    g.roundRect(cx - (w * lerp(0.6, 1, expo(pill))) / 2, y, w * lerp(0.6, 1, expo(pill)), h, h / 2)
    g.fill()
    g.stroke()
    g.restore()
    riseText(g, tx.cta, cx, L.cta[0], { size, weight: 700, spacing: 4 }, at(0.8))
  }
  riseText(g, tx.dates, cx, L.dates[0], { size: L.dates[1], family: 'mono', weight: 600, spacing: 4, maxW: W - 110 }, at(0.95))
  const url = TL.site.url
  riseText(g, url ? url.replace(/^https?:\/\//, '').replace(/\/$/, '') : tx.soon, cx, L.soon[0], { size: L.soon[1], family: 'mono', weight: 600, spacing: 4, color: '#8FE9FF', maxW: W - 110 }, at(1.1))
  if (url && window.qrcode) qr(g, url, V ? cx : W - 210, V ? 1640 : H - 210, V ? 210 : 230, at(1.2))
}

function qr(g, url, x, y, size, alpha) {
  if (alpha <= 0) return
  const code = window.qrcode(0, 'M')
  code.addData(url)
  code.make()
  const n = code.getModuleCount()
  const cell = Math.floor(size / (n + 8))
  const s = cell * (n + 8)
  g.save()
  g.globalAlpha = alpha
  g.fillStyle = '#FFFFFF'
  g.fillRect(x - s / 2, y - s / 2, s, s)
  g.fillStyle = '#05071A'
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (code.isDark(r, c)) g.fillRect(x - s / 2 + (c + 4) * cell, y - s / 2 + (r + 4) * cell, cell, cell)
  }
  g.restore()
}

/* ═════════ cutting it together ═════════ */
let SEGMENTS = []
const ENTER = { portal: [0.5, 0.45], zoom: [0.22, 0.22], whip: [0.2, 0.22], fade: [0.3, 0.3], morph: [0.35, 0.45], collapse: [0.45, 0.35] }

function segmentAt(t) {
  let i = 0
  while (i < SEGMENTS.length - 1 && t >= SEGMENTS[i + 1].start) i++
  return i
}
/* which segments are on screen at t, and how far through the change between them we are */
function plan(t) {
  const i = segmentAt(t)
  for (const j of [i + 1, i]) {
    const s = SEGMENTS[j]
    if (!s || !ENTER[s.enter]) continue
    const [before, after] = ENTER[s.enter]
    if (t > s.start - before && t < s.start + after) return { from: SEGMENTS[j - 1], to: s, p: span(t, s.start - before, s.start + after) }
  }
  return { to: SEGMENTS[i] }
}

function whipCopy(g, img, dx, blur) {
  const n = blur > 4 ? 7 : 1
  for (let k = 0; k < n; k++) {
    g.globalAlpha = 1 / (k + 1)
    g.drawImage(img, dx + (k - (n - 1) / 2) * blur, 0)
  }
  g.globalAlpha = 1
}
function scaled(g, img, s, alpha, cx = W / 2, cy = H / 2) {
  g.save()
  g.globalAlpha = clamp(alpha)
  g.translate(cx, cy)
  g.scale(s, s)
  g.drawImage(img, -cx, -cy)
  g.restore()
}

function composite(g, t) {
  const { from, to, p } = plan(t)
  if (!from) return to.draw(g, t)
  const a = layerA.getContext('2d')
  const b = layerB.getContext('2d')
  from.draw(a, t)
  to.draw(b, t)
  const e = io(p)
  g.fillStyle = '#05071A'
  g.fillRect(0, 0, W, H)
  if (to.enter === 'portal') {
    const R = e * Math.hypot(W, H) * 0.56
    scaled(g, layerA, 1 + e * 0.3, 1)
    g.save()
    g.beginPath()
    g.arc(W / 2, H / 2, R, 0, 7)
    g.clip()
    scaled(g, layerB, lerp(1.18, 1, e), 1)
    g.restore()
    g.save()
    g.globalCompositeOperation = 'lighter'
    for (const [c, off] of [[RED, -7], [BLUE, 7]]) {
      g.strokeStyle = rgb(c, (1 - e) * 0.9 + 0.1 * (p < 1))
      g.lineWidth = 12
      g.shadowColor = rgb(c, 1)
      g.shadowBlur = 40
      g.beginPath()
      g.arc(W / 2 + off, H / 2, R, 0, 7)
      g.stroke()
    }
    g.restore()
  } else if (to.enter === 'zoom') {
    scaled(g, layerA, 1 + e * 0.35, 1)
    scaled(g, layerB, lerp(0.86, 1, e), e)
  } else if (to.enter === 'whip') {
    const blur = Math.sin(p * Math.PI) * W * 0.035
    whipCopy(g, layerA, -W * e, blur)
    g.save()
    g.translate(W * (1 - e), 0)
    g.beginPath()
    g.rect(0, 0, W, H)
    g.clip()
    whipCopy(g, layerB, 0, blur)
    g.restore()
  } else if (to.enter === 'morph') {
    // the desktop picture folds down into the shape of the phone
    scaled(g, layerB, lerp(1.1, 1, e), e)
    const x = lerp(0, PHONE.x, e)
    const y = lerp(0, PHONE.y, e)
    g.save()
    g.globalAlpha = 1 - io(span(p, 0.45, 1))
    g.beginPath()
    g.roundRect(x, y, lerp(W, PHONE.w, e), lerp(H, PHONE.h, e), e * PHONE.w * 0.11)
    g.clip()
    const s = Math.max(lerp(W, PHONE.w, e) / W, lerp(H, PHONE.h, e) / H)
    g.drawImage(layerA, x + (lerp(W, PHONE.w, e) - W * s) / 2, y + (lerp(H, PHONE.h, e) - H * s) / 2, W * s, H * s)
    g.restore()
  } else if (to.enter === 'collapse') {
    const cy = V ? H * 0.43 : H * 0.47
    const R = (1 - e) * Math.hypot(W, H) * 0.62
    scaled(g, layerB, lerp(1.2, 1, e), 1)
    g.save()
    g.beginPath()
    g.arc(W / 2, cy, R, 0, 7)
    g.clip()
    scaled(g, layerA, 1 - e * 0.25, 1)
    g.restore()
    g.save()
    g.globalCompositeOperation = 'lighter'
    for (const [c, off] of [[RED, -7], [BLUE, 7]]) {
      g.strokeStyle = rgb(c, 0.85 * Math.sin(p * Math.PI))
      g.lineWidth = 10
      g.shadowColor = rgb(c, 1)
      g.shadowBlur = 40
      g.beginPath()
      g.arc(W / 2 + off, cy, R, 0, 7)
      g.stroke()
    }
    g.restore()
  } else {
    g.drawImage(layerA, 0, 0)
    g.globalAlpha = e
    g.drawImage(layerB, 0, 0)
    g.globalAlpha = 1
  }
}

function needed(t) {
  const { from, to } = plan(t)
  const list = []
  for (const seg of [from, to]) {
    const clip = seg?.clip
    if (!clip) continue
    list.push(clipFrame(clip, t))
    if (clip.phone) {
      const phones = TL.clips.filter((c) => c.phone)
      const prev = phones[phones.indexOf(clip) - 1]
      if (prev) list.push(clipFrame(prev, clip.start))
      list.push(frameKey('phone', 'm_sched', CFG.counts['phone/m_sched'] - 1))
    }
  }
  return list
}

window.render = async (t) => {
  const list = needed(t)
  await Promise.all(list.filter((k) => !frames.has(k)).map(async (k) => {
    const res = await fetch(`/frames/${k}`)
    if (!res.ok) throw new Error(`missing footage frame ${k}`)
    frames.set(k, await createImageBitmap(await res.blob()))
  }))
  for (const [k, bmp] of frames) {
    if (frames.size <= 12) break
    if (!list.includes(k)) {
      bmp.close()
      frames.delete(k)
    }
  }
  main.save()
  composite(main, t)
  captions(main, t)
  main.restore()
}

window.ready = (async () => {
  CFG = await (await fetch('/config.json')).json()
  TL = CFG.timeline
  const faces = [
    new FontFace(FAMILY.display, 'url(/fonts/display.woff2)', { weight: '200 800', stretch: '75% 100%' }),
    new FontFace(FAMILY.body, 'url(/fonts/body.woff2)', { weight: '400 700' }),
    new FontFace(FAMILY.mono, 'url(/fonts/mono.woff2)', { weight: '100 800' }),
  ]
  for (const f of faces) document.fonts.add(await f.load())
  mark = new Image()
  mark.src = '/mark.svg'
  await mark.decode()
  SEGMENTS = [
    { start: 0, draw: intro },
    ...TL.clips.map((clip) => ({ start: clip.start, enter: clip.enter, clip, draw: (g, t) => (clip.phone ? phoneScene : desktopScene)(g, t, clip) })),
    { start: TL.clips.at(-1).end, enter: 'collapse', draw: outro },
  ]
  sampleWord()
  return true
})()
