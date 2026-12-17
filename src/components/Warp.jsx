import { useEffect, useRef, useState } from 'react'
import { store } from '../lib/store'
import { tint } from '../lib/theme'

const DURATION = 1000
const WARM = ['255,255,255', '243,250,246', '243,250,246', '243,250,246', '243,250,246']
const COOL = ['255,255,255', '243,250,246', '178,222,198', '178,222,198', '243,250,246']
const sm = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const outCubic = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3)

/**
 * Tap a node and you fly into it. Four beats, ~1 second:
 *  1. a shock ring leaves the node and the streaks wind up (anticipation, accelerating),
 *  2. the screen fills with light and the page jumps underneath,
 *  3. the tunnel closes behind you: an iris opens from the middle and the lens relaxes (the 3D camera flies in),
 *  4. the card settles into place (CSS, driven by html[data-arrive]).
 * Decorative; skipped entirely for reduced motion.
 */
export default function Warp() {
  const [run, setRun] = useState(null)
  const busy = useRef(false)
  const wrap = useRef(null)
  const cv = useRef(null)

  useEffect(() => {
    const on = (e) => {
      if (busy.current) return
      busy.current = true
      setRun({ ...e.detail, k: Date.now() })
    }
    window.addEventListener('inventum:warp', on)
    return () => window.removeEventListener('inventum:warp', on)
  }, [])

  useEffect(() => {
    if (!run) return
    const canvas = cv.current
    const box = wrap.current
    const ctx = canvas.getContext('2d')
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    const W = window.innerWidth
    const H = window.innerHeight
    canvas.width = W * dpr
    canvas.height = H * dpr
    ctx.scale(dpr, dpr)

    // the flight starts at the node you tapped (or mid-screen if it is off screen)
    const o = run.origin
    const on = o && o.x > 0 && o.x < W && o.y > 0 && o.y < H
    const cx = on ? o.x : W / 2
    const cy = on ? o.y : H * 0.46
    const mx = W / 2
    const my = H * 0.46
    const R = Math.max(Math.hypot(cx, cy), Math.hypot(W - cx, cy), Math.hypot(cx, H - cy), Math.hypot(W - cx, H - cy)) * 0.95
    const irisMax = Math.max(Math.hypot(mx, my), Math.hypot(W - mx, my), Math.hypot(mx, H - my), Math.hypot(W - mx, H - my)) + 90

    const alt = store.warpTone === 'alt'
    const COLORS = alt ? COOL : WARM
    box.style.background = tint('#142C20')
    const N = W < 700 ? 130 : 220
    const rays = Array.from({ length: N }, () => ({
      a: Math.random() * Math.PI * 2,
      r: Math.random() * 0.9,
      s: 0.35 + Math.random() * 0.9,
      w: 0.7 + Math.random() * 1.8,
      c: COLORS[(Math.random() * COLORS.length) | 0],
    }))

    box.style.setProperty('--mx', mx + 'px')
    box.style.setProperty('--my', my + 'px')
    box.style.setProperty('--hole', '-80px')

    let raf = 0
    let last = performance.now()
    const t0 = last
    let fired = false
    let landed = false

    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const u = (now - t0) / DURATION

      const cover = sm(0, 0.4, u) // beat 1-2: winding up, then full
      const iris = outCubic((u - 0.44) / 0.46) // beat 3: the tunnel closes behind you
      const boost = 0.25 + 4.4 * cover * cover * (1 - 0.7 * sm(0.45, 0.95, u))

      store.warp = cover * (1 - sm(0.5, 1, u))
      box.style.opacity = u < 0.4 ? String(cover) : '1'
      box.style.setProperty('--hole', (-80 + (irisMax + 80) * iris).toFixed(1) + 'px')

      if (!fired && u >= 0.42) {
        fired = true
        run.onPeak?.()
      }
      if (!landed && u >= 0.46) {
        landed = true
        document.documentElement.dataset.arrive = '1'
        if (navigator.vibrate) navigator.vibrate(16)
        setTimeout(() => delete document.documentElement.dataset.arrive, 900)
      }

      ctx.globalCompositeOperation = 'source-over'
      ctx.fillStyle = 'rgba(20,44,32, 0.36)'
      ctx.fillRect(0, 0, W, H)
      ctx.globalCompositeOperation = 'lighter'

      for (const p of rays) {
        p.r += p.s * boost * dt * (0.25 + p.r * 1.8)
        if (p.r > 1.15) {
          p.r = 0.02 + Math.random() * 0.12
          p.a = Math.random() * Math.PI * 2
        }
        const tail = Math.min(p.r, 0.04 + 0.2 * boost * p.r)
        const x1 = cx + Math.cos(p.a) * p.r * R
        const y1 = cy + Math.sin(p.a) * p.r * R * 0.85
        const x0 = cx + Math.cos(p.a) * (p.r - tail) * R
        const y0 = cy + Math.sin(p.a) * (p.r - tail) * R * 0.85
        ctx.strokeStyle = `rgba(${p.c}, ${(0.2 + 0.7 * Math.min(1, p.r * 1.6)).toFixed(2)})`
        ctx.lineWidth = p.w * (0.5 + p.r)
        ctx.beginPath()
        ctx.moveTo(x0, y0)
        ctx.lineTo(x1, y1)
        ctx.stroke()
      }

      // a shock ring leaves the node the instant you tap it
      const ring = sm(0, 0.3, u)
      if (ring > 0 && ring < 1) {
        ctx.strokeStyle = `rgba(246,253,248, ${(0.85 * (1 - ring)).toFixed(3)})`
        ctx.lineWidth = 2.5 * (1 - ring) + 0.5
        ctx.beginPath()
        ctx.arc(cx, cy, 8 + ring * R * 0.35, 0, Math.PI * 2)
        ctx.stroke()
      }

      // the node you are flying into
      const glow = cover * (1 - sm(0.45, 0.8, u))
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.26)
      g.addColorStop(0, `rgba(246,253,248, ${(0.85 * glow).toFixed(3)})`)
      g.addColorStop(0.35, alt ? `rgba(246,253,248, ${(0.3 * glow).toFixed(3)})` : `rgba(246,253,248, ${(0.3 * glow).toFixed(3)})`)
      g.addColorStop(1, alt ? 'rgba(246,253,248, 0)' : 'rgba(246,253,248, 0)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, W, H)

      if (u < 1) raf = requestAnimationFrame(frame)
      else {
        store.warp = 0
        busy.current = false
        setRun(null)
      }
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      store.warp = 0
      busy.current = false
    }
  }, [run])

  if (!run) return null
  return (
    <div className="warp" ref={wrap} aria-hidden="true">
      <canvas ref={cv} className="warp__cv" style={{ width: '100%', height: '100%' }} />
    </div>
  )
}
