import { store } from './store'
import { isLite } from './lite'

// 4×4 Bayer matrix: the classic ordered-dither threshold pattern
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16)

/**
 * A "dither explosion": a ring of chunky square pixels bursts out of a point and thins to nothing,
 * using ordered dithering so the shockwave looks like an old 1-bit screen. One temporary canvas,
 * a few thousand cells, ~0.8 s, then it removes itself. Skipped in Lite mode and with reduced motion.
 */
export function ditherBurst(x = window.innerWidth / 2, y = window.innerHeight / 2, size = 240) {
  if (store.reduced || isLite() || typeof document === 'undefined') return
  const CELL = 7
  const R = size
  const side = R * 2 + CELL * 2
  const cv = document.createElement('canvas')
  cv.setAttribute('aria-hidden', 'true')
  cv.width = side
  cv.height = side
  cv.style.cssText = `position:fixed;left:${x - side / 2}px;top:${y - side / 2}px;width:${side}px;height:${side}px;pointer-events:none;z-index:300;image-rendering:pixelated`
  const ctx = cv.getContext('2d')
  if (!ctx) return
  document.body.appendChild(cv)

  const n = Math.floor(side / CELL)
  const c = n / 2
  const t0 = performance.now()
  const DUR = 820

  const frame = (now) => {
    const t = Math.min(1, (now - t0) / DUR)
    const ease = 1 - Math.pow(1 - t, 3)
    const radius = ease * (n / 2 - 1)
    const width = 2.5 + (1 - t) * 5 // ring thickness in cells
    ctx.clearRect(0, 0, side, side)
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const d = Math.hypot(i + 0.5 - c, j + 0.5 - c)
        const edge = Math.abs(d - radius)
        if (edge > width) continue
        // brightness: strongest at the ring's crest, fading with time
        const v = (1 - edge / width) * (1 - t * 0.85)
        if (v <= BAYER[(j & 3) * 4 + (i & 3)]) continue
        ctx.fillStyle = edge < width * 0.35 ? '#F6FDF8' : '#BDD7C8'
        ctx.fillRect(i * CELL, j * CELL, CELL - 1, CELL - 1)
      }
    }
    if (t < 1) requestAnimationFrame(frame)
    else cv.remove()
  }
  requestAnimationFrame(frame)
}
