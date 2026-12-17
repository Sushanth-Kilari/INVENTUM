import { tintVec } from './theme'

// Doom's green fire: particles paint where it burns, a small shader turns that into flame.

/** a soft white spot: particles only paint where the fire is, the shader decides how it looks */
export function spotSprite() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  r.addColorStop(0, 'rgba(255,255,255,1)')
  r.addColorStop(0.5, 'rgba(255,255,255,0.5)')
  r.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = r
  g.fillRect(0, 0, 64, 64)
  return c
}

const VERT = 'attribute vec2 p; varying vec2 v; void main(){ v = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5); gl_Position = vec4(p, 0.0, 1.0); }'
const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v; uniform sampler2D heat; uniform float t, feature; uniform vec2 origin, size;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y); }
float fbm(vec2 p){ float n = 0.0, a = 0.55; for (int i = 0; i < 4; i++) { n += a * noise(p); p *= 2.07; a *= 0.5; } return n; }
void main(){
  vec2 p = (origin + v * size) / feature * vec2(1.15, 0.42); // drawn out tall, like flame
  vec2 warp = vec2(fbm(p + vec2(0.0, t * 1.6)) - 0.52, fbm(p + vec2(5.2, t * 1.6 + 1.3)) - 0.45);
  float d = texture2D(heat, v + warp * feature * vec2(2.3, 1.8) / size).r;
  float lick = fbm(p * vec2(2.1, 2.6) + warp * 2.5 + vec2(0.0, t * 3.6));
  d *= clamp(lick * 2.3 - 0.28, 0.06, 2.0); // high contrast is what gives it separate, pointed tongues
  float a = smoothstep(0.07, 0.42, d) * 0.96;
  // dark at the torn edges, emerald through the body, pale only at the very heart
  vec3 col = mix(vec3(0.0, 0.17, 0.11), vec3(0.01, 0.72, 0.36), smoothstep(0.1, 0.46, d));
  col = mix(col, vec3(0.12, 1.0, 0.55), smoothstep(0.46, 0.8, d));
  col = mix(col, vec3(0.8, 1.0, 0.9), smoothstep(0.86, 1.3, d));
  gl_FragColor = vec4(col * a, a);
}`

/** the flame's four greens, in whatever the theme says (it is lit once, at the start of a visit) */
const recolour = (src) => {
  const v3 = (hex) => `vec3(${tintVec(hex).map((n) => n.toFixed(3)).join(', ')})`
  return src
    .replace('vec3(0.0, 0.17, 0.11)', v3('#002B1C'))
    .replace('vec3(0.01, 0.72, 0.36)', v3('#03B85C'))
    .replace('vec3(0.12, 1.0, 0.55)', v3('#1FFF8C'))
    .replace('vec3(0.8, 1.0, 0.9)', v3('#CCFFE6'))
}

/** turns the painted heat into flame on its own off-screen canvas; returns null where WebGL is missing */
export function fireShader() {
  const cv = document.createElement('canvas')
  const gl = cv.getContext('webgl', { premultipliedAlpha: true })
  if (!gl) return null
  const prog = gl.createProgram()
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, recolour(FRAG)]]) {
    const sh = gl.createShader(type)
    gl.shaderSource(sh, src)
    gl.compileShader(sh)
    gl.attachShader(prog, sh)
  }
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn('green fire:', gl.getProgramInfoLog(prog))
    return null
  }
  gl.useProgram(prog)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  const at = gl.getAttribLocation(prog, 'p')
  gl.enableVertexAttribArray(at)
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  for (const [k, val] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, val)
  const U = Object.fromEntries(['t', 'feature', 'origin', 'size'].map((n) => [n, gl.getUniformLocation(prog, n)]))
  return {
    cv,
    render(source, box, scale, t, feature) {
      const w = Math.max(2, Math.round(box.w * scale))
      const h = Math.max(2, Math.round(box.h * scale))
      if (cv.width !== w || cv.height !== h) {
        cv.width = w
        cv.height = h
      }
      gl.viewport(0, 0, w, h)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
      gl.uniform1f(U.t, t)
      gl.uniform1f(U.feature, feature)
      gl.uniform2f(U.origin, box.x, box.y)
      gl.uniform2f(U.size, box.w, box.h)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    },
  }
}

/** points along the edge of the artwork, as fractions of its size: where the flames are born */
export function outline(img) {
  const w = 130
  const h = Math.round((w * img.height) / img.width)
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d', { willReadFrequently: true })
  g.drawImage(img, 0, 0, w, h)
  const a = g.getImageData(0, 0, w, h).data
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : a[(y * w + x) * 4 + 3])
  const pts = []
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (at(x, y) > 150 && (at(x - 2, y) < 60 || at(x + 2, y) < 60 || at(x, y - 2) < 60 || at(x, y + 2) < 60)) pts.push([x / w, y / h])
    }
  }
  return pts
}
