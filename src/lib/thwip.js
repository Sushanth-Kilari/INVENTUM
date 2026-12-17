/**
 * Click or tap anywhere and a crackling bolt of energy jumps from the bottom corner to the spot and ends in a
 * rune ring. One shared canvas, drawn only while an animation is running. Off in Lite mode and reduced motion;
 * ignored on form fields and on the spinning stack (that one needs the drag).
 */
import { store } from './store'
import { isLite } from './lite'

export function initThwip() {
  let cv = null
  let ctx = null
  let raf = 0
  const shots = []

  const ensure = () => {
    if (cv) return
    cv = document.createElement('canvas')
    cv.className = 'thwip'
    cv.setAttribute('aria-hidden', 'true')
    document.body.appendChild(cv)
    ctx = cv.getContext('2d')
  }
  const size = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    cv.width = Math.round(innerWidth * dpr)
    cv.height = Math.round(innerHeight * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  const bolt = (a, b, w) => {
    const dx = b[0] - a[0]
    const dy = b[1] - a[1]
    const len = Math.hypot(dx, dy) || 1
    const n = Math.max(2, Math.round(len / 34))
    ctx.beginPath(); ctx.moveTo(a[0], a[1])
    for (let i = 1; i < n; i++) {
      const j = (Math.random() - 0.5) * 18
      ctx.lineTo(a[0] + (dx * i) / n - (dy / len) * j, a[1] + (dy * i) / n + (dx / len) * j)
    }
    ctx.lineTo(b[0], b[1])
    ctx.lineWidth = w + 4; ctx.strokeStyle = 'rgba(47,224,122,0.35)'; ctx.stroke()
    ctx.lineWidth = w; ctx.strokeStyle = 'rgba(220,255,233,0.95)'; ctx.stroke()
  }

  const frame = (now) => {
    ctx.clearRect(0, 0, innerWidth, innerHeight)
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i]
      const t = (now - s.t0) / 560
      if (t >= 1) { shots.splice(i, 1); continue }
      const shoot = Math.min(1, t / 0.2) // the bolt strikes first
      const head = [s.fx + (s.x - s.fx) * shoot, s.fy + (s.y - s.fy) * shoot]
      const tail = t > 0.4 ? (t - 0.4) / 0.4 : 0 // then burns away behind itself
      const from = [s.fx + (head[0] - s.fx) * Math.min(1, tail), s.fy + (head[1] - s.fy) * Math.min(1, tail)]
      ctx.globalAlpha = 1 - Math.max(0, (t - 0.55) / 0.45)
      if (tail < 1) bolt(from, head, 1.4)
      if (shoot >= 1) {
        // a turning rune ring where it lands
        const g = Math.min(1, (t - 0.2) / 0.3)
        ctx.lineWidth = 1.4
        ctx.strokeStyle = 'rgba(134,255,184,0.95)'
        for (const [r, sides, spin] of [[18, 6, 1], [11, 3, -1.6]]) {
          ctx.beginPath()
          for (let k = 0; k <= sides; k++) {
            const a = (k / sides) * Math.PI * 2 + s.rot + t * 3 * spin
            ctx[k ? 'lineTo' : 'moveTo'](s.x + Math.cos(a) * r * g, s.y + Math.sin(a) * r * g)
          }
          ctx.stroke()
        }
      }
    }
    ctx.globalAlpha = 1
    if (shots.length) raf = requestAnimationFrame(frame)
    else { raf = 0; ctx.clearRect(0, 0, innerWidth, innerHeight) }
  }

  const down = (e) => {
    if (e.button !== 0 || store.reduced || isLite()) return
    if (e.target.closest?.('input, textarea, select, .lab__holo, .ncore, .modal')) return
    ensure()
    size()
    shots.push({ x: e.clientX, y: e.clientY, fx: e.clientX < innerWidth / 2 ? -8 : innerWidth + 8, fy: innerHeight + 8, t0: performance.now(), rot: Math.random() * 0.8 })
    if (!raf) raf = requestAnimationFrame(frame)
  }
  window.addEventListener('pointerdown', down, { passive: true })
  return () => {
    window.removeEventListener('pointerdown', down)
    cancelAnimationFrame(raf)
    cv?.remove()
  }
}
