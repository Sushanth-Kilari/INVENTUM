import { useEffect, useRef } from 'react'
import { store, ticker } from '../lib/store'
import WorldTree from './WorldTree'

const TAU = Math.PI * 2
const calm = () => store.reduced || document.documentElement.classList.contains('is-lite')
const back = (v) => 1 + 2.7 * (v - 1) ** 3 + 1.7 * (v - 1) ** 2

/**
 * An incursion opening behind the title: streaks of light circling a tilted ring, emerald from one world and gold
 * from the other, in front of the timeline tree. It leans with the pointer, flares on a click and opens wider as you scroll past.
 */
export default function Portal() {
  const canvas = useRef(null)
  const glow = useRef(null)

  useEffect(() => {
    const cv = canvas.current
    const hero = cv.closest('.hero')
    const title = hero.querySelector('.hero__title')
    const g = cv.getContext('2d')
    const count = window.innerWidth < 640 ? 300 : 620
    const bits = Array.from({ length: count }, (_, i) => ({
      a: Math.random() * TAU,
      r: 1 + (Math.random() - 0.5) * (i % 7 === 0 ? 0.42 : 0.14),
      v: 0.35 + Math.random() * 0.75,
      w: 0.5 + Math.random() * (i % 11 === 0 ? 2.6 : 1.4),
      white: i % 9 === 0,
    }))
    const box = { w: 0, h: 0, cx: 0, cy: 0, rx: 0, ry: 0, at: 0 }
    let t = 0
    let burst = 0
    let dirty = true

    const measure = () => {
      const h = hero.getBoundingClientRect()
      const r = title.getBoundingClientRect()
      if (box.w !== h.width || box.h !== h.height) {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
        box.w = h.width
        box.h = h.height
        cv.width = h.width * dpr
        cv.height = h.height * dpr
        g.setTransform(dpr, 0, 0, dpr, 0, 0)
        dirty = true
      }
      const narrow = h.width < 640
      box.cx = h.width / 2
      box.cy = r.top - h.top + r.height / 2
      box.rx = Math.min(h.width * 0.47, r.width * (narrow ? 0.62 : 0.56))
      box.ry = Math.max(r.height * (narrow ? 0.74 : 1.02), 90)
      glow.current.style.cssText = `left:${box.cx}px;top:${box.cy}px;width:${box.rx * 2}px;height:${box.ry * 2}px`
    }

    const arc = (tilt, scale, alpha, width, color, from, to) => {
      g.globalAlpha = alpha
      g.lineWidth = width
      g.strokeStyle = color
      g.beginPath()
      g.ellipse(box.cx, box.cy, box.rx * scale, box.ry * scale, tilt, from, to)
      g.stroke()
    }

    const stop = ticker.add((dt) => {
      if (store.sc > 0.9 && !dirty) return
      const now = performance.now()
      if (now - box.at > 600) {
        box.at = now
        measure()
      }
      if (calm()) {
        if (!dirty) return
        dirty = false
        g.clearRect(0, 0, box.w, box.h)
        g.globalCompositeOperation = 'lighter'
        for (const [s, a, w] of [[1, 0.7, 2.5], [1.07, 0.3, 1.2], [0.92, 0.25, 1]]) {
          arc(-0.05, s, a, w, '#34F085', Math.PI / 2, Math.PI * 1.5)
          arc(-0.05, s, a, w, '#EAB854', -Math.PI / 2, Math.PI / 2)
        }
        return
      }
      dirty = false
      t += dt
      burst = Math.max(0, burst - dt * 1.8)
      const scrolled = Math.min(1, window.scrollY / window.innerHeight)
      const open = back(Math.min(1, t / 1.6)) * (1 + scrolled * 0.55)
      const { px, py, on } = store.ptr
      const lx = on ? (px / window.innerWidth - 0.5) : 0
      const ly = on ? (py / window.innerHeight - 0.5) : 0
      const tilt = -0.05 + lx * 0.08
      const cx = box.cx + lx * 26
      const cy = box.cy + ly * 16
      const ct = Math.cos(tilt)
      const st = Math.sin(tilt)

      // fade what was there, so every streak leaves a tail
      g.globalCompositeOperation = 'destination-out'
      g.globalAlpha = 1
      g.fillStyle = `rgba(0,0,0,${Math.min(1, dt * 8)})`
      g.fillRect(0, 0, box.w, box.h)
      g.globalCompositeOperation = 'lighter'
      g.lineCap = 'round'
      for (const b of bits) {
        const was = b.a
        b.a += b.v * dt * (1 + burst * 2)
        const r = b.r * (1 + burst * (b.r - 0.86) * 0.9 + Math.sin(t * 2 + b.a * 3) * 0.012) * open
        const x0 = Math.cos(was) * box.rx * r
        const y0 = Math.sin(was) * box.ry * r
        const x1 = Math.cos(b.a) * box.rx * r
        const y1 = Math.sin(b.a) * box.ry * r
        const side = Math.cos(b.a)
        g.strokeStyle = b.white ? '#FFFFFF' : side < -0.25 ? '#34F085' : side > 0.25 ? '#EAB854' : '#CCEE88'
        g.globalAlpha = (1 - scrolled * 0.75) * (b.white ? 0.9 : 0.72)
        g.lineWidth = b.w
        g.beginPath()
        g.moveTo(cx + x0 * ct - y0 * st, cy + x0 * st + y0 * ct)
        g.lineTo(cx + x1 * ct - y1 * st, cy + x1 * st + y1 * ct)
        g.stroke()
      }
      g.globalAlpha = 1
    })

    const hit = () => { burst = 1 }
    hero.addEventListener('pointerdown', hit, { passive: true })
    const resize = () => { box.at = 0; dirty = true }
    window.addEventListener('resize', resize)
    return () => {
      stop()
      hero.removeEventListener('pointerdown', hit)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return (
    <div className="portal" aria-hidden="true">
      <WorldTree />
      <i className="portal__glow" ref={glow} />
      <canvas ref={canvas} />
      <p className="uni mono uni--a">World A</p>
      <p className="uni mono uni--b">World B</p>
    </div>
  )
}
