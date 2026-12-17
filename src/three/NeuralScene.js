import * as THREE from 'three'
import { onTheme, tint, tintVec } from '../lib/theme'

/**
 * THE NEURAL FRONTIER — the WebGL layer.
 *
 * A feed-forward network seen as architecture: stacked layers of nodes
 * joined by edges, with a single continuous RED THREAD winding through every
 * layer. Scrolling drags the thread's bright head (and the camera) along it,
 * so the page reads as one connected journey. At the very end every layer
 * collapses onto the thread: the network converges into a single line.
 *
 * No data or UI lives here — it only reads `store` and draws.
 */

const TIERS = {
  // layers, scale = neurons per layer multiplier, k = links per neuron to the next layer, ambient = depth dust
  high: { layers: 9, scale: 1, k: 99, ambient: 260, dpr: 1.75 },
  mid: { layers: 9, scale: 0.78, k: 9, ambient: 160, dpr: 1.5 },
  low: { layers: 9, scale: 0.85, k: 8, ambient: 170, dpr: 1.5 },
}

const SPACING = 4.6
const COLORS = {
  steel: new THREE.Color('#BDD7C8'),
  red: new THREE.Color('#F6FDF8'),
  warm: new THREE.Color('#F6FDF8'),
  alt: new THREE.Color('#BDD7C8'),
}

function rng(seed) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** piecewise-smooth interpolation of keyframes indexed by chapter 0..n-1 */
function keyed(arr, c) {
  const i = Math.min(arr.length - 2, Math.max(0, Math.floor(c)))
  return arr[i] + (arr[i + 1] - arr[i]) * smooth(0, 1, c - i)
}

/* ───────────────────────── shaders ───────────────────────── */

const COMMON = /* glsl */ `
uniform float uTime;
uniform vec2  uPointer;
uniform float uPointerOn;
uniform vec2  uTan;
uniform float uConverge;
uniform vec4  uRipple;
uniform float uAspect;
varying float vGlow;
varying float vDist;
uniform float uCat;
uniform float uDive;
attribute float aCat;
varying float vBoost;
float catBoost(float c){
  if (c < -1.5) return mix(0.4, 0.22, uDive); // links between layers: quieter than the layers themselves
  if (c < -0.5) return mix(1.0, 0.5, uDive);
  float on = step(abs(c - uCat), 0.5);
  return mix(0.8, mix(0.3, 1.3, on), uDive);
}

float hash31(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }

vec4 place(vec3 p){
  float h = hash31(p);
  p += 0.05 * vec3(sin(uTime*0.5 + h*40.0), cos(uTime*0.43 + h*31.0), sin(uTime*0.37 + h*23.0));
  // the whole network breathes: a slow ripple runs outward from the middle
  p.xy *= 1.0 + 0.014 * sin(uTime*1.1 - length(p.xy)*0.9 - p.z*0.35);
  p.z += 0.12 * sin(uTime*0.8 + length(p.xy)*0.6 + p.z);
  p.xy *= mix(1.0, 0.035, uConverge);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float depth = max(-mv.z, 0.1);

  // pointer: nodes lean away from the cursor, with a screen-constant radius
  vec2 pv = uPointer * uTan * depth;
  vec2 dl = mv.xy - pv;
  float d = length(dl);
  float rad = 0.13 * depth;
  float push = exp(-(d*d)/(rad*rad)) * uPointerOn;
  mv.xy += dl/(d + 1e-3) * push * rad * 0.55;
  mv.z  += push * rad * 0.3;

  // click ripple travelling across the screen
  vec4 cp = projectionMatrix * mv;
  vec2 ndc = cp.xy / cp.w;
  vec2 rd = (ndc - uRipple.xy) * vec2(uAspect, 1.0);
  float rr = length(rd);
  float age = uRipple.z;
  float wave = age >= 0.0 ? exp(-pow((rr - age*1.25)/0.12, 2.0)) * exp(-age*1.25) : 0.0;
  mv.xy += (rd/(rr + 1e-3)) * wave * depth * 0.07;

  vGlow = push*0.8 + wave;
  vDist = depth;
  return mv;
}
`

const SIGNAL = /* glsl */ `
uniform float uLayers;
uniform float uSig;
varying float vSig;
varying float vT;
float sigAt(float lc, float seed){
  float total = uLayers + 5.0;
  float s = 0.0;
  for (int k = 0; k < 2; k++){
    float front = fract(uSig + float(k)/2.0 + seed*0.2) * total - 2.5;
    float x = lc - front;
    s += exp(-x*x*1.7);
  }
  return s * smoothstep(0.42, 0.56, seed);
}
`

const LINE_VS = /* glsl */ `
${COMMON}
${SIGNAL}
attribute float aL;
attribute float aSeed;
varying float vSide;
void main(){
  vSide = position.x + sin(position.y*1.7 + position.z*0.6)*0.55; // jagged border between the universes
  vec4 mv = place(position);
  vSig = sigAt(aL, aSeed);
  vT = clamp(aL / max(uLayers - 1.0, 1.0), 0.0, 1.0);
  vBoost = catBoost(aCat);
  gl_Position = projectionMatrix * mv;
}
`

const LINE_FS = /* glsl */ `
uniform vec3 uU1; uniform vec3 uU2; uniform vec3 uSteel; uniform vec3 uRed; uniform vec3 uWarm; uniform vec3 uAlt; uniform vec2 uPointer; uniform float uDim; uniform float uGain;
varying float vGlow; varying float vDist; varying float vSig; varying float vBoost; varying float vT;
varying float vSide;
vec3 universe(){
  vec3 u = mix(uU1, uU2, smoothstep(-1.6, 1.6, vSide));
  return mix(u, vec3(0.90, 0.98, 0.93), exp(-vSide*vSide*1.3)*0.8); // the rift
}
void main(){
  float fade = smoothstep(90.0, 14.0, vDist) * smoothstep(1.2, 4.5, vDist);
  float sg = clamp(vSig, 0.0, 1.0);
  // half ember, half terracotta: the pulse starts ember and turns terracotta as it crosses the network
  vec3 pulse = mix(uRed, uAlt, smoothstep(0.3, 0.7, vT));
  vec3 idle = universe();
  vec3 col = mix(idle, pulse, sg);
  col = mix(col, uWarm, clamp(vGlow, 0.0, 1.0) * 0.25);
  // amber: where the pointer touches, and at the crest of a pulse, the lightning turns yellow
  // amber where the pointer is on the left half of the screen, terracotta on the right half
  vec3 zap = mix(vec3(0.97, 0.99, 0.98), vec3(0.74, 0.84, 0.78), smoothstep(-0.05, 0.3, uPointer.x));
  vec3 crest = mix(vec3(0.97, 0.99, 0.98), vec3(0.86, 0.94, 0.89), smoothstep(0.35, 0.7, vT));
  col = mix(col, zap, clamp(vGlow, 0.0, 1.0) * 0.8);
  col = mix(col, crest, smoothstep(0.8, 1.0, sg) * 0.7);
  float a = (0.36 + 0.5*sg + vGlow*0.4) * uDim * uGain * fade * vBoost;
  gl_FragColor = vec4(col, a);
}
`

const POINT_VS = /* glsl */ `
${COMMON}
${SIGNAL}
attribute float aL;
attribute float aSeed;
attribute float aSize;
uniform float uScale;
varying float vSide;
void main(){
  vSide = position.x + sin(position.y*1.7 + position.z*0.6)*0.55; // jagged border between the universes
  vec4 mv = place(position);
  vSig = sigAt(aL, aSeed);
  vT = clamp(aL / max(uLayers - 1.0, 1.0), 0.0, 1.0);
  vBoost = catBoost(aCat);
  gl_Position = projectionMatrix * mv;
  float s = 0.4 * aSize * (1.0 + vSig*1.5 + vGlow*1.3);
  gl_PointSize = clamp(s * uScale / vDist, 1.0, 54.0);
}
`

const POINT_FS = /* glsl */ `
uniform vec3 uU1; uniform vec3 uU2; uniform vec3 uRed; uniform vec3 uWarm; uniform vec3 uAlt; uniform vec2 uPointer; uniform float uDim; uniform float uGain;
varying float vGlow; varying float vDist; varying float vSig; varying float vBoost; varying float vT;
varying float vSide;
vec3 universe(){
  vec3 u = mix(uU1, uU2, smoothstep(-1.6, 1.6, vSide));
  return mix(u, vec3(0.90, 0.98, 0.93), exp(-vSide*vSide*1.3)*0.8); // the rift
}
void main(){
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  float core = smoothstep(0.5, 0.0, d);
  float fade = smoothstep(90.0, 14.0, vDist) * smoothstep(1.2, 4.5, vDist);
  float sg = clamp(vSig, 0.0, 1.0);
  float a = core*core * (0.6 + 0.4*sg + vGlow*0.8) * uDim * uGain * fade * vBoost;
  vec3 rest = mix(universe(), uWarm, 0.3);
  vec3 col = mix(rest, mix(uRed, uAlt, smoothstep(0.3, 0.7, vT)), sg);
  vec3 zap = mix(vec3(0.97, 0.99, 0.98), vec3(0.74, 0.84, 0.78), smoothstep(-0.05, 0.3, uPointer.x));
  vec3 crest = mix(vec3(0.97, 0.99, 0.98), vec3(0.86, 0.94, 0.89), smoothstep(0.35, 0.7, vT));
  col = mix(col, zap, clamp(vGlow, 0.0, 1.0) * 0.75);
  col = mix(col, crest, smoothstep(0.85, 1.0, sg) * 0.6);
  gl_FragColor = vec4(col, a);
}
`

const THREAD_VS = /* glsl */ `
${COMMON}
varying float vU;
void main(){
  vU = uv.x;
  vec4 mv = place(position);
  gl_Position = projectionMatrix * mv;
}
`

const THREAD_FS = /* glsl */ `
uniform vec3 uRed; uniform vec3 uWarm; uniform float uHead; uniform float uDimT;
varying float vU; varying float vGlow; varying float vDist;
void main(){
  float fade = smoothstep(110.0, 16.0, vDist) * smoothstep(4.5, 13.0, vDist);
  float lit  = smoothstep(uHead + 0.004, uHead - 0.004, vU);
  float head = exp(-pow((vU - uHead)/0.02, 2.0));
  vec3 col = mix(uRed, uWarm, head*0.65 + vGlow*0.2);
  float a = (0.12 + 0.38*lit + 0.65*head + vGlow*0.25) * uDimT * fade;
  gl_FragColor = vec4(col, a);
}
`

const EVENT_VS = /* glsl */ `
${COMMON}
attribute float aIdx;
uniform float uScale; uniform float uStop;
varying float vHot; varying float vOn; varying float vK;
void main(){
  vec4 mv = place(position);
  vK = mod(aCat, 2.0);
  gl_Position = projectionMatrix * mv;
  float hot = exp(-pow(aIdx - uStop, 2.0) * 3.0) * uDive;
  float on = step(abs(aCat - uCat), 0.5);
  vHot = hot;
  vOn = mix(0.85, mix(0.35, 1.0, on), uDive);
  gl_PointSize = clamp(0.95 * (1.0 + hot*0.9 + vGlow) * uScale / vDist, 4.0, 130.0);
}
`

const EVENT_FS = /* glsl */ `
uniform vec3 uRed; uniform vec3 uWarm; uniform vec3 uAlt;
varying float vHot; varying float vOn; varying float vDist; varying float vK;
void main(){
  float d = length(gl_PointCoord - 0.5) * 2.0;
  if (d > 1.0) discard;
  float ring = smoothstep(0.64, 0.58, d) - smoothstep(0.5, 0.44, d);
  float core = smoothstep(0.3, 0.22, d);
  float halo = pow(1.0 - d, 3.0) * (0.22 + vHot * 0.6);
  vec3 col = mix(uWarm, mix(uRed, uAlt, vK), clamp(vHot, 0.0, 1.0));
  float a = (ring * 0.9 + core + halo) * vOn * smoothstep(1.2, 3.5, vDist);
  gl_FragColor = vec4(col, a);
}
`

const HEAD_VS = /* glsl */ `
${COMMON}
uniform float uScale; uniform float uHeadSize;
void main(){
  vec4 mv = place(position);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(uHeadSize * uScale / vDist, 2.0, 160.0);
}
`

const HEAD_FS = /* glsl */ `
uniform vec3 uRed; uniform vec3 uWarm;
varying float vDist; varying float vGlow;
void main(){
  float d = length(gl_PointCoord - 0.5) * 2.0;
  if (d > 1.0) discard;
  float halo = pow(1.0 - d, 2.6);
  float core = smoothstep(0.2, 0.0, d);
  vec3 col = mix(uRed, uWarm, core);
  gl_FragColor = vec4(col, halo*0.55 + core*0.9);
}
`

/* ───────────────────────── scene ───────────────────────── */

export function createNeuralScene(canvas, opts) {
  const { tier = 'mid', onDemand = false, store, ticker, keyEls = [], keyLayers = [], diveEvents = [], catCount = 1, eventEls = [] } = opts
  const cfg = TIERS[tier] || TIERS.mid

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  })
  let dpr = Math.min(window.devicePixelRatio || 1, cfg.dpr)
  renderer.setPixelRatio(dpr)
  renderer.setClearColor(0x000000, 0)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 200)
  const root = new THREE.Group()
  scene.add(root)

  /* ── build the network ── */
  const rand = rng(20260)
  const L = cfg.layers
  const layers = []
  const ringR = []
  const webEdges = []
  for (let i = 0; i < L; i++) {
    // every layer is a loose cloud of neurons, each wired to its closest neighbours
    const spokes = Math.max(9, Math.round(cfg.scale * 12)) + (i % 3)
    const rings = tier === 'low' ? 4 : 5
    const z = ((L - 1) / 2) * SPACING - i * SPACING
    const base = (3.0 + 2.4 * Math.sin(i * 0.9 + 0.4)) * (i === 0 || i === L - 1 ? 0.78 : 1.25) * 1.4 // bigger webs: spokes and rings read clearly
    ringR.push(base)
    const twist = i * 0.09
    const hub = { x: 0, y: 0, z, i, k: 0, th: 0, rr: 0, size: 2.1 }
    const nodes = [hub]
    const grid = []
    for (let r = 0; r < rings; r++) {
      const row = []
      const r0 = base * Math.pow((r + 1) / rings, 0.85) // rings crowd toward the centre, like the real thing
      for (let sp = 0; sp < spokes; sp++) {
        const th = (sp / spokes) * Math.PI * 2 + twist + (rand() - 0.5) * 0.75
        const rr = r0 * (0.68 + rand() * 0.64)
        const n = { x: rr * Math.cos(th), y: rr * Math.sin(th) * 0.8, z: z + (rand() - 0.5) * 0.16, i, k: nodes.length, th, rr, size: 0.75 + rand() * 0.5 }
        row.push(n)
        nodes.push(n)
      }
      grid.push(row)
    }
    layers.push(nodes)
    const seen = new Set()
    for (const node of nodes) {
      nodes
        .filter((o) => o !== node)
        .sort((p, q) => (p.x - node.x) ** 2 + (p.y - node.y) ** 2 - (q.x - node.x) ** 2 - (q.y - node.y) ** 2)
        .slice(0, 2)
        .forEach((o) => {
          const id = node.k < o.k ? `${node.k}-${o.k}` : `${o.k}-${node.k}`
          if (seen.has(id)) return
          seen.add(id)
          webEdges.push([node, o, rand()])
        })
    }
  }

  const nearest = (from, nodes, n) =>
    nodes
      .map((o) => ({ o, d: (o.x - from.x) ** 2 + (o.y - from.y) ** 2 }))
      .sort((a, b) => a.d - b.d)
      .slice(0, n)
      .map((r) => r.o)

  // links running on to the next layer
  const edges = webEdges.slice()
  for (let i = 0; i < L - 1; i++) {
    for (const a of layers[i]) {
      const [first, second] = nearest(a, layers[i + 1], 2)
      if (rand() < 0.55) edges.push([a, first, rand(), -2])
      if (second && rand() < 0.18) edges.push([a, second, rand(), -2])
      if (i < L - 2 && rand() < 0.04) edges.push([a, nearest(a, layers[i + 2], 1)[0], rand(), -2])
    }
  }

  // ── event clusters: each category is a small constellation tied into the network ──
  const netNodes = layers.flat()
  const evNodes = []
  const dust = []
  {
    const r2 = rng(777)
    const catN = Math.max(1, catCount)
    const centers = []
    for (let ci = 0; ci < catN; ci++) {
      const ang = ci * 0.95 + 0.5
      const R = 14 + (ci % 2) * 3.5
      const z = ((L - 1) / 2) * SPACING * 0.82 * (1 - (2 * ci) / Math.max(1, catN - 1))
      centers.push(new THREE.Vector3(Math.cos(ang) * R, Math.sin(ang) * R * 0.72, z))
    }
    const per = new Array(catN).fill(0)
    diveEvents.forEach((e, idx) => {
      const c = centers[e.cat]
      const k = per[e.cat]++
      const a = k * 2.4 + e.cat
      const n = {
        x: c.x + Math.cos(a) * 3.2 * (0.6 + r2() * 0.6),
        y: c.y + Math.sin(a) * 2.6 * (0.6 + r2() * 0.6) + (r2() - 0.5) * 1.5,
        z: c.z + (r2() - 0.5) * 5,
        cat: e.cat,
        idx,
      }
      n.i = (L - 1) / 2 - n.z / SPACING
      evNodes.push(n)
    })
    const dustN = tier === 'low' ? 16 : 34
    const near = (from, arr, n) =>
      arr
        .map((o) => ({ o, d: (o.x - from.x) ** 2 + (o.y - from.y) ** 2 + (o.z - from.z) ** 2 }))
        .filter((r) => r.d > 0)
        .sort((p, q) => p.d - q.d)
        .slice(0, n)
        .map((r) => r.o)
    centers.forEach((c, ci) => {
      const ds = []
      for (let k = 0; k < dustN; k++) {
        const th = r2() * Math.PI * 2
        const ph = Math.acos(2 * r2() - 1)
        const rr = Math.cbrt(r2()) * 5
        const d = { x: c.x + rr * Math.sin(ph) * Math.cos(th), y: c.y + rr * Math.sin(ph) * Math.sin(th) * 0.8, z: c.z + rr * Math.cos(ph), cat: ci }
        d.i = (L - 1) / 2 - d.z / SPACING
        ds.push(d)
      }
      dust.push(...ds)
      ds.forEach((d) => near(d, ds, 2).forEach((o) => edges.push([d, o, r2(), ci])))
      const mine = evNodes.filter((n) => n.cat === ci)
      mine.forEach((en, j) => {
        near(en, ds, 6).forEach((d) => edges.push([en, d, r2(), ci]))
        near(en, netNodes, 2).forEach((n) => edges.push([en, n, r2(), ci]))
        if (mine[j + 1]) edges.push([en, mine[j + 1], r2(), ci])
      })
    })
  }

  // edges
  {
    const pos = new Float32Array(edges.length * 6)
    const aL = new Float32Array(edges.length * 2)
    const aSeed = new Float32Array(edges.length * 2)
    const aCatE = new Float32Array(edges.length * 2).fill(-1)
    edges.forEach(([a, b, s, cat], e) => {
      if (cat != null) aCatE[e * 2] = aCatE[e * 2 + 1] = cat
      pos.set([a.x, a.y, a.z, b.x, b.y, b.z], e * 6)
      aL[e * 2] = a.i
      aL[e * 2 + 1] = b.i
      aSeed[e * 2] = aSeed[e * 2 + 1] = s
    })
    var edgeGeo = new THREE.BufferGeometry()
    edgeGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    edgeGeo.setAttribute('aL', new THREE.BufferAttribute(aL, 1))
    edgeGeo.setAttribute('aSeed', new THREE.BufferAttribute(aSeed, 1))
    edgeGeo.setAttribute('aCat', new THREE.BufferAttribute(aCatE, 1))
  }

  // nodes
  const ambient = Array.from({ length: cfg.ambient }, () => {
    const z = (rand() - 0.5) * (L - 1) * SPACING * 1.15
    return { x: (rand() - 0.5) * 26, y: (rand() - 0.5) * 17, z, i: (L - 1) / 2 - z / SPACING, size: 0.3 + rand() * 0.25, seed: 0.2 }
  })
  const all = [...netNodes, ...dust, ...ambient]
  {
    const pos = new Float32Array(all.length * 3)
    const aL = new Float32Array(all.length)
    const aSeed = new Float32Array(all.length)
    const aSize = new Float32Array(all.length)
    const aCatN = new Float32Array(all.length).fill(-1)
    all.forEach((n, j) => {
      if (n.cat != null) aCatN[j] = n.cat
      pos.set([n.x, n.y, n.z], j * 3)
      aL[j] = n.i
      aSeed[j] = n.seed ?? rand()
      aSize[j] = n.size ?? 0.9 + rand() * 0.7
    })
    var nodeGeo = new THREE.BufferGeometry()
    nodeGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    nodeGeo.setAttribute('aL', new THREE.BufferAttribute(aL, 1))
    nodeGeo.setAttribute('aSeed', new THREE.BufferAttribute(aSeed, 1))
    nodeGeo.setAttribute('aSize', new THREE.BufferAttribute(aSize, 1))
    nodeGeo.setAttribute('aCat', new THREE.BufferAttribute(aCatN, 1))
  }

  // the red thread: one node per layer, winding outward
  const chain = []
  let cur = nearest({ x: 0, y: 0 }, layers[0], 1)[0]
  chain.push(cur)
  for (let i = 1; i < L; i++) {
    const cand = nearest(cur, layers[i], 5)
    const want = cur.th + 0.9
    cand.sort((a, b) => Math.abs(Math.sin((a.th - want) / 2)) - Math.abs(Math.sin((b.th - want) / 2)))
    cur = cand[0]
    chain.push(cur)
  }
  const curve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(chain[0].x * 0.5, chain[0].y * 0.5, chain[0].z + 4),
      ...chain.map((n) => new THREE.Vector3(n.x, n.y, n.z)),
      new THREE.Vector3(chain[L - 1].x * 0.5, chain[L - 1].y * 0.5, chain[L - 1].z - 4),
    ],
    false,
    'centripetal',
  )

  /* ── uniforms shared by every material ── */
  const shared = {
    uTime: { value: 0 },
    uPointer: { value: new THREE.Vector2() },
    uPointerOn: { value: 0 },
    uTan: { value: new THREE.Vector2(1, 1) },
    uConverge: { value: 0 },
    uRipple: { value: new THREE.Vector4(0, 0, -1, 0) },
    uAspect: { value: 1 },
    uLayers: { value: L },
    uSig: { value: 0 },
    uDim: { value: 1 },
    uGain: { value: 1 },
    uScale: { value: 1 },
    uCat: { value: -1 },
    uDive: { value: 0 },
    uStop: { value: 0 },
    uSteel: { value: COLORS.steel },
    uRed: { value: COLORS.red },
    uWarm: { value: COLORS.warm },
    uAlt: { value: COLORS.alt },
    uU1: { value: new THREE.Vector3(0.15, 0.94, 0.49) }, // the two universes
    uU2: { value: new THREE.Vector3(0.92, 0.74, 0.38) },
  }
  const mat = (vs, fs, extra = {}, additive = false) =>
    new THREE.ShaderMaterial({
      vertexShader: vs,
      fragmentShader: fs,
      uniforms: { ...shared, ...extra },
      transparent: true,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    })

  const lines = new THREE.LineSegments(edgeGeo, mat(LINE_VS, LINE_FS))
  const points = new THREE.Points(nodeGeo, mat(POINT_VS, POINT_FS, {}, true))
  lines.frustumCulled = points.frustumCulled = false
  root.add(lines, points)

  const evGeo = new THREE.BufferGeometry()
  {
    const pos = new Float32Array(evNodes.length * 3)
    const idx = new Float32Array(evNodes.length)
    const cat = new Float32Array(evNodes.length)
    evNodes.forEach((n, j) => {
      pos.set([n.x, n.y, n.z], j * 3)
      idx[j] = n.idx
      cat[j] = n.cat
    })
    evGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    evGeo.setAttribute('aIdx', new THREE.BufferAttribute(idx, 1))
    evGeo.setAttribute('aCat', new THREE.BufferAttribute(cat, 1))
  }
  const evPoints = new THREE.Points(evGeo, mat(EVENT_VS, EVENT_FS))
  evPoints.frustumCulled = false
  root.add(evPoints)

  // the dive camera: sits OUTSIDE each event node looking inward, so the network is always the backdrop
  let divePos = null
  let diveLook = null
  if (evNodes.length >= 2) {
    const look = evNodes.map((n) => new THREE.Vector3(n.x, n.y, n.z))
    const posPts = look.map((p) => {
      const out = new THREE.Vector3(p.x, p.y, 0).normalize()
      return p.clone().addScaledVector(out, 7.5).add(new THREE.Vector3(0, 1.1, 2.6))
    })
    divePos = new THREE.CatmullRomCurve3(posPts, false, 'catmullrom', 0.5)
    diveLook = new THREE.CatmullRomCurve3(look, false, 'catmullrom', 0.5)
  }

  const threadU = { uHead: { value: 0 }, uDimT: { value: 1 } }
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 380, 0.022, 5, false), mat(THREAD_VS, THREAD_FS, threadU))
  tube.frustumCulled = false
  root.add(tube)

  const headGeo = new THREE.BufferGeometry()
  headGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3))
  const headU = { uHeadSize: { value: 1.5 } }
  const head = new THREE.Points(headGeo, mat(HEAD_VS, HEAD_FS, headU, true))
  head.frustumCulled = false
  root.add(head)

  /* ── key nodes (DOM-labelled, accessible) ── */
  const keyPts = keyLayers.map((li, n) => {
    const layer = layers[Math.min(L - 2, Math.max(1, li))]
    const want = (n / Math.max(1, keyLayers.length)) * Math.PI * 2 + 0.4
    let best = layer[0]
    let bestScore = -1e9
    for (const nd of layer) {
      const score = Math.cos(nd.th - want) * 0.6 + nd.rr * 0.5
      if (score > bestScore) {
        bestScore = score
        best = nd
      }
    }
    return new THREE.Vector3(best.x, best.y, best.z)
  })

  /* ── sizing ── */
  let w = 1
  let h = 1
  let dirty = true
  const wear = () => {
    shared.uU1.value.set(...tintVec('#26F07D'))
    shared.uU2.value.set(...tintVec('#EBBD61'))
    shared.uSteel.value.set(tint('#BDD7C8'))
    shared.uRed.value.set(tint('#F6FDF8'))
    shared.uWarm.value.set(tint('#F6FDF8'))
    shared.uAlt.value.set(tint('#BDD7C8'))
    dirty = true
  }
  wear()
  const offTheme = onTheme(wear)
  let viewShift = 0
  function resize() {
    w = window.innerWidth
    h = window.innerHeight
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    shared.uAspect.value = w / h
    updateScale()
    dirty = true
  }
  function updateScale() {
    const tan = Math.tan((camera.fov * Math.PI) / 360)
    shared.uTan.value.set(tan * camera.aspect, tan)
    shared.uScale.value = (h * dpr) / (2 * tan)
  }
  resize()
  window.addEventListener('resize', resize, { passive: true })

  /* ── camera rig ── */
  const tmpA = new THREE.Vector3()
  const tmpB = new THREE.Vector3()
  const dir = new THREE.Vector3()
  const right = new THREE.Vector3()
  const UP = new THREE.Vector3(0, 1, 0)
  const lookNow = new THREE.Vector3(0, 0, 2)
  const posNow = new THREE.Vector3(13, 5.5, 27)
  const wantPos = new THREE.Vector3()
  const wantLook = new THREE.Vector3()
  const diveP = new THREE.Vector3()
  const diveL = new THREE.Vector3()
  let rigInit = false

  //            hero  ally  lab  about events sched  exper  team  students gallery spons  venue  faq   footer
  const K_BACK = [0, 2.2, 3.4, 8.5, 4.2, 6.4, 3.6, 5.4, 7.2, 4.4, 6.0, 4.8, 13]
  const K_X = [0, 0.5, 0.9, -3.4, 2.4, -2.2, 1.6, -0.5, -2.6, 2.0, -1.4, 1.2, 0]
  const K_Y = [0, 0.4, 0.7, 2.6, 0.4, 1.6, 0.2, 1.1, 2.0, 0.6, 1.2, 0.5, 0]
  const K_FOV = [46, 48, 50, 52, 48, 50, 48, 50, 52, 48, 50, 48, 44]
  const K_DIM = [0.85, 0.7, 0.55, 0.62, 0.45, 0.52, 0.4, 0.43, 0.46, 0.36, 0.42, 0.4, 0.8]

  function rig(dt, sc, time) {
    const mobile = w < 760
    shared.uGain.value = mobile ? 2.5 : 1.5
    const tHead = 0.035 + 0.93 * Math.min(1, sc / (chapters_n - 1))
    const tCam = Math.max(0, tHead - 0.045)
    curve.getPointAt(Math.min(0.995, tCam), tmpA)
    curve.getPointAt(Math.min(0.999, tHead + 0.09), tmpB)
    dir.copy(tmpB).sub(tmpA).normalize()
    right.crossVectors(dir, UP).normalize()
    const back = keyed(K_BACK, sc) * (mobile ? 1.15 : 1)
    const fx = keyed(K_X, sc) * (mobile ? 0.85 : 1)
    const fy = keyed(K_Y, sc)
    const follow = tmpA.clone().addScaledVector(dir, -back).addScaledVector(right, fx).addScaledVector(UP, fy)

    // hero pose (a wide oblique establishing shot)
    const heroPos = mobile ? new THREE.Vector3(2, 2, 31) : new THREE.Vector3(5, 2, 24)
    const heroLook = mobile ? new THREE.Vector3(-1.5, -1, 0) : new THREE.Vector3(-4, -0.5, 0)
    const wBlend = smooth(0.04, 0.96, sc)
    wantPos.copy(heroPos).lerp(follow, wBlend)
    wantLook.copy(heroLook).lerp(tmpB, wBlend)

    // the dive overrides the chapter pose while we are inside the event track
    const dv = smooth(0, 1, store.dive.on)
    if (dv > 0.001 && divePos) {
      const t = Math.min(1, Math.max(0, store.dive.s / (evNodes.length - 1)))
      divePos.getPoint(t, diveP)
      diveLook.getPoint(t, diveL)
      wantPos.lerp(diveP, dv)
      wantLook.lerp(diveL, dv)
    }

    // pointer parallax in camera space
    const px = store.ptr.sx * store.ptr.on
    const py = store.ptr.sy * store.ptr.on
    const drift = store.reduced ? 0 : Math.sin(time * 0.17) * 0.6
    wantPos.addScaledVector(right, px * 1.1 + drift * 0.3).addScaledVector(UP, py * 0.7)

    if (!rigInit) {
      posNow.copy(wantPos)
      lookNow.copy(wantLook)
      rigInit = true
    } else {
      const k = 1 - Math.exp(-dt * 5.5)
      posNow.lerp(wantPos, k)
      lookNow.lerp(wantLook, k)
    }
    camera.position.copy(posNow)
    camera.lookAt(lookNow)

    const kick = store.reduced ? 0 : Math.min(1, Math.abs(store.vel) / 2600) * 6 + store.warp * 24
    const fov = keyed(K_FOV, sc) + (52 - keyed(K_FOV, sc)) * dv + kick
    if (Math.abs(fov - camera.fov) > 0.01) {
      camera.fov = fov
      camera.updateProjectionMatrix()
      updateScale()
    }

    // shift the hero composition to the right on wide screens so the type has room
    const shift = !mobile && w > 1000 ? 0.15 * (1 - smooth(0, 1, sc)) * (1 - dv) - 0.17 * dv : 0
    if (Math.abs(shift - viewShift) > 0.0004) {
      viewShift = shift
      if (Math.abs(shift) > 0.0004) camera.setViewOffset(w, h, -w * shift, 0, w, h)
      else camera.clearViewOffset()
      camera.updateProjectionMatrix()
    }

    // uniforms driven by the chapter coordinate
    shared.uDim.value = keyed(K_DIM, sc) * (store.category ? 1.1 : 1)
    threadU.uDimT.value = Math.max(0.85, shared.uDim.value)
    threadU.uHead.value = tHead
    shared.uConverge.value = smooth(9.15, 10, sc)
    shared.uDive.value = dv
    shared.uCat.value = store.dive.cat
    shared.uStop.value = store.dive.s
    curve.getPointAt(tHead, tmpB)
    headGeo.attributes.position.set([tmpB.x, tmpB.y, tmpB.z])
    headGeo.attributes.position.needsUpdate = true
    headU.uHeadSize.value = 0.6 + (store.category ? 0.6 : 0)
    return tHead
  }

  /* ── frame loop ── */
  let time = store.reduced ? 3.2 : 0
  let rippleAt = -1
  let seenRipple = store.ripple.n
  let sigAcc = 0
  let lastSc = -1
  let lastPx = -9
  let lastPy = -9
  let frames = 0
  let acc = 0
  let capped = false
  let skip = false
  const v = new THREE.Vector3()

  let avoidEls = null
  const avoid = () => {
    if (!avoidEls) avoidEls = [...document.querySelectorAll('.hero__cta, .hero__tag, .hero__meta, .hero__top')]
    return avoidEls.map((e) => e.getBoundingClientRect())
  }

  function updateEvents() {
    const on = store.dive.on
    for (let i = 0; i < eventEls.length; i++) {
      const el = eventEls[i]
      const n = evNodes[i]
      if (!el || !n) continue
      if (on < 0.12) {
        if (el.dataset.on !== '0') {
          el.dataset.on = '0'
          el.style.visibility = 'hidden'
        }
        continue
      }
      v.set(n.x, n.y, n.z).project(camera)
      const sx = (v.x * 0.5 + 0.5) * w
      const sy = (-v.y * 0.5 + 0.5) * h
      const vis = v.z < 1 && sx > 20 && sx < w - 20 && sy > 70 && sy < h - 20
      el.style.visibility = vis ? 'visible' : 'hidden'
      el.dataset.on = vis ? '1' : '0'
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`
      el.style.opacity = String(Math.min(1, (on - 0.12) * 2.2) * (n.cat === store.dive.cat ? 1 : 0.55))
      const hot = Math.abs(n.idx - store.dive.s) < 0.5 ? '1' : '0'
      if (el.dataset.hot !== hot) el.dataset.hot = hot
    }
  }

  function updateKeys(sc) {
    const show = sc < 0.7
    for (let i = 0; i < keyEls.length; i++) {
      const el = keyEls[i]
      if (!el) continue
      if (!show) {
        if (el.dataset.on !== '0') {
          el.dataset.on = '0'
          el.style.visibility = 'hidden'
        }
        continue
      }
      v.copy(keyPts[i]).project(camera)
      const inFront = v.z < 1
      const sx = (v.x * 0.5 + 0.5) * w
      const sy = (-v.y * 0.5 + 0.5) * h
      let inView = inFront && sx > 24 && sx < w - 24 && sy > 80 && sy < h - 80
      // never sit on top of the hero's own buttons / copy — they must stay tappable
      if (inView) {
        for (const r of avoid()) {
          if (sx > r.left - 26 && sx < r.right + 26 && sy > r.top - 26 && sy < r.bottom + 26) {
            inView = false
            break
          }
        }
      }
      el.style.visibility = inView ? 'visible' : 'hidden'
      el.dataset.on = inView ? '1' : '0'
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`
      el.style.opacity = String(1 - smooth(0.3, 0.7, sc))
    }
  }

  const stop = ticker.add((dt, t) => {
    if (capped) {
      skip = !skip
      if (skip) return
      dt *= 2
    }
    const sc = store.sc

    // pointer + ripple
    shared.uPointer.value.set(store.ptr.sx, store.ptr.sy)
    shared.uPointerOn.value += (store.ptr.on * (store.fine ? 1 : 0.9) - shared.uPointerOn.value) * (1 - Math.exp(-dt * 8))
    if (store.ripple.n !== seenRipple) {
      seenRipple = store.ripple.n
      if (!store.reduced) {
        rippleAt = t
        shared.uRipple.value.x = store.ripple.x
        shared.uRipple.value.y = store.ripple.y
      }
    }
    const age = rippleAt < 0 ? -1 : t - rippleAt
    if (age > 2.6) rippleAt = -1
    shared.uRipple.value.z = rippleAt < 0 ? -1 : age

    if (!store.reduced) time += dt
    shared.uTime.value = time
    const tHead = rig(dt, sc, time)
    sigAcc += store.reduced ? 0 : Math.abs(store.vel) * dt * 0.00009 + store.warp * dt * 1.4
    shared.uSig.value = time * 0.03 + sc * 0.07 + sigAcc

    if (onDemand) {
      const moved =
        Math.abs(sc - lastSc) > 0.0004 ||
        Math.abs(store.ptr.sx - lastPx) > 0.002 ||
        Math.abs(store.ptr.sy - lastPy) > 0.002 ||
        rippleAt >= 0 ||
        shared.uPointerOn.value > 0.01
      if (!moved && !dirty) return
    }
    lastSc = sc
    lastPx = store.ptr.sx
    lastPy = store.ptr.sy
    dirty = false

    updateKeys(sc)
    updateEvents()
    renderer.render(scene, camera)

    // adaptive quality: if the device struggles, drop resolution then frame-rate
    if (!onDemand) {
      frames++
      acc += dt
      if (frames === 90) {
        const ms = (acc / frames) * 1000
        if (ms > 27 && dpr > 1) {
          dpr = 1
          renderer.setPixelRatio(1)
          resize()
        } else if (ms > 40) capped = true
        frames = 0
        acc = 0
      }
    }
    void tHead
  })

  return {
    dispose() {
      offTheme()
      stop()
      window.removeEventListener('resize', resize)
      edgeGeo.dispose()
      nodeGeo.dispose()
      headGeo.dispose()
      tube.geometry.dispose()
      evGeo.dispose()
      ;[lines, points, tube, head, evPoints].forEach((m) => m.material.dispose())
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}

const chapters_n = 13
