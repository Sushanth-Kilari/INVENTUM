import { isWitch, onTheme } from '../lib/theme'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { store, ticker } from '../lib/store'
import { spotSprite, fireShader } from '../lib/fire'

/**
 * The INVENTUM phoenix, once per visit: it climbs out of green fire, flies into the logo at the top left and is
 * gone, so nothing is left standing in front of the tree. Lite mode, reduced motion and arriving part-way down
 * the page skip it; the logo in the header is always there.
 */
const SRC = `${import.meta.env.BASE_URL}brand/phoenix.webp`
const LEAVE = 2.3 // seconds: risen, sets off for the logo
const LAND = 3.2 // seconds: arrived
const calm = () => store.reduced || document.documentElement.classList.contains('is-lite')
const clamp01 = (v) => Math.min(1, Math.max(0, v))
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const rand = (a, b) => a + Math.random() * (b - a)

export default function Crest() {
  const stage = useRef(null)
  const canvas = useRef(null)
  const [gone, setGone] = useState(() => calm() || window.scrollY > 80)

  useEffect(() => {
    if (gone) return
    const el = stage.current
    const cv = canvas.current
    const g = cv.getContext('2d')
    const SPOT = spotSprite()
    const flames = fireShader()
    if (!flames) {
      setGone(true)
      return
    }
    const heat = document.createElement('canvas') // where the fire is, painted small
    const hg = heat.getContext('2d')
    const img = new Image()
    let t = 0
    let owed = 0
    let path = null // from here to the logo, measured as it sets off
    const fire = []
    img.src = SRC

    const step = (dt) => {
      for (let i = fire.length - 1; i >= 0; i--) {
        const f = fire[i]
        f.age += dt
        if (f.age >= f.life) {
          fire[i] = fire[fire.length - 1]
          fire.pop()
          continue
        }
        // tongues curl as they go, and are drawn upward
        f.vx = f.vx * (1 - dt * 1.5) + (Math.sin(f.age * 10 + f.seed + f.y * 0.03) + Math.sin(f.age * 23 + f.seed * 2) * 0.6) * f.size * 22 * dt
        f.vy = f.vy * (1 - dt * 0.8) - f.size * 6 * dt
        f.x += f.vx * dt
        f.y += f.vy * dt
      }
    }

    /** paint every live flame into the heat map, then let the shader turn it into fire */
    const burn = (W, H, feature) => {
      const scale = 0.4
      const w = Math.max(2, Math.round(W * scale))
      const h = Math.max(2, Math.round(H * scale))
      if (heat.width !== w || heat.height !== h) {
        heat.width = w
        heat.height = h
      }
      hg.setTransform(1, 0, 0, 1, 0, 0)
      hg.globalCompositeOperation = 'source-over'
      hg.fillStyle = '#000'
      hg.fillRect(0, 0, w, h)
      hg.globalCompositeOperation = 'lighter'
      for (const f of fire) {
        const k = f.age / f.life
        const r = f.size * 2.3 * (k < 0.15 ? 0.55 + (k / 0.15) * 0.45 : 1 - (k - 0.15) * 0.95)
        const a = Math.atan2(f.vx, -f.vy)
        const cos = Math.cos(a) * scale
        const sin = Math.sin(a) * scale
        hg.setTransform(cos, sin, -sin, cos, f.x * scale, f.y * scale)
        hg.globalAlpha = Math.min(1, (1 - k) * 1.3) * 0.28
        hg.drawImage(SPOT, -r, -r * 2.5, r * 2, r * 3.6)
      }
      hg.globalAlpha = 1
      flames.render(heat, { x: 0, y: 0, w: W, h: H }, 0.9, t, feature)
    }

    const stop = ticker.add((dt) => {
      // scrolled away or switched to Lite before it arrived: it is simply in the logo already
      if (calm() || window.scrollY > 80) return setGone(true)
      if (!img.complete || !img.naturalWidth) return
      dt = Math.max(0, dt)
      t += dt
      if (t >= LAND) return setGone(true)

      const W = cv.clientWidth
      const H = cv.clientHeight
      const w = el.clientWidth
      const h = el.clientHeight
      const x0 = -cv.offsetLeft // the artwork's place inside the larger canvas
      const y0 = -cv.offsetTop

      // the fire it comes out of; it is left behind as the bird sets off
      owed += 320 * smooth(0, 0.4, t) * (1 - smooth(LEAVE - 0.3, LEAVE + 0.2, t)) * dt
      for (; owed >= 1; owed--) {
        const across = rand(-1, 1)
        const tall = (1 - Math.abs(across) * 0.7) * (0.55 + 0.45 * Math.abs(Math.sin(t * 3 + across * 7)))
        if (fire.length < 500) {
          fire.push({ x: x0 + w * (0.5 + across * 0.4), y: y0 + h * 0.93 + rand(-3, 4), vx: rand(-0.04, 0.04) * w, vy: -rand(0.55, 1) * w * (0.15 + tall), size: rand(0.028, 0.048) * w, life: rand(0.55, 0.95), age: 0, seed: Math.random() * 6.28 })
        }
      }
      step(dt)

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
        cv.width = Math.round(W * dpr)
        cv.height = Math.round(H * dpr)
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, W, H)
      burn(W, H, Math.max(6, w * 0.07))
      g.drawImage(flames.cv, 0, 0, W, H)

      const born = smooth(0.2, 1.7, t)
      if (born > 0) {
        const y = y0 + (1 - born) * h * 0.14
        g.save()
        if (born < 1) {
          // it comes up out of the fire: chest first
          g.beginPath()
          g.rect(0, y + h * (1 - born * 1.05), W, h * 1.1)
          g.clip()
        }
        g.shadowColor = 'rgba(47,224,122,0.55)'
        g.shadowBlur = 18
        g.filter = isWitch() ? 'hue-rotate(205deg)' : 'none'
        g.drawImage(img, x0, y, w, h)
        g.restore()
      }

      if (t >= LEAVE) {
        if (!path) {
          const mark = document.querySelector('.topbar .brand .mark')
          if (!mark) return setGone(true)
          const a = el.getBoundingClientRect()
          const b = mark.getBoundingClientRect()
          path = { x: b.left + b.width / 2 - (a.left + a.width / 2), y: b.top + b.height / 2 - (a.top + a.height / 2), s: b.width / a.width }
        }
        const k = smooth(LEAVE, LAND, t)
        el.style.transform = `translate(${path.x * k}px, ${path.y * k}px) scale(${1 + (path.s - 1) * k})`
      }
    })

    const offTheme = onTheme(() => setGone(true)) // the intro is cut short rather than finish in the old colours
    return () => {
      offTheme()
      stop()
    }
  }, [gone])

  if (gone) return null
  return createPortal(
    <div className="crest" ref={stage} aria-hidden="true">
      <canvas ref={canvas} />
    </div>,
    document.body,
  )
}
