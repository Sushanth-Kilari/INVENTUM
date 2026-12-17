import { useEffect, useRef } from 'react'
import { useStill } from '../hooks/useStill'

const RAMP = ' .:-=+*#%@'

/**
 * An ASCII animation: a field of drifting characters with the word INVENTUM burning through it.
 * Canvas text, ~24 fps, only runs while on screen. Lite mode / reduced motion draws a single still frame.
 */
export default function AsciiStrip({ word = 'INVENTUM' }) {
  const cv = useRef(null)
  const still = useStill()

  useEffect(() => {
    const canvas = cv.current
    const ctx = canvas.getContext('2d')
    let raf = 0
    let on = false
    let cols = 0
    let rows = 0
    let inside = null
    let last = 0
    const CW = 9
    const CH = 16

    const build = () => {
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.font = `600 ${CH - 2}px "JetBrains Mono Variable", ui-monospace, monospace`
      ctx.textBaseline = 'top'
      cols = Math.floor(w / CW)
      rows = Math.floor(h / CH)
      // mask: draw the word big, read which cells are covered
      const m = document.createElement('canvas')
      m.width = cols
      m.height = rows
      const mc = m.getContext('2d', { willReadFrequently: true })
      mc.fillStyle = '#FFFFFF'
      mc.textAlign = 'center'
      mc.textBaseline = 'middle'
      let fs = rows * 1.15
      mc.font = `900 ${fs}px "Bricolage Grotesque Variable", Arial Narrow, sans-serif`
      const tw = mc.measureText(word).width
      if (tw > cols * 0.92) {
        fs *= (cols * 0.92) / tw
        mc.font = `900 ${fs}px "Bricolage Grotesque Variable", Arial Narrow, sans-serif`
      }
      mc.fillText(word, cols / 2, rows / 2 + fs * 0.04)
      const d = mc.getImageData(0, 0, cols, rows).data
      inside = new Uint8Array(cols * rows)
      for (let i = 0; i < cols * rows; i++) inside[i] = d[i * 4 + 3] > 110 ? 1 : 0
    }

    const draw = (t) => {
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      ctx.clearRect(0, 0, w, h)
      for (let pass = 0; pass < 2; pass++) {
        ctx.fillStyle = pass ? '#F6FDF8' : 'rgba(246,253,248, 0.5)'
        for (let j = 0; j < rows; j++) {
          for (let i = 0; i < cols; i++) {
            const inn = inside[j * cols + i]
            if (inn !== pass) continue
            const v = (Math.sin(i * 0.12 + t * 1.3) + Math.sin(j * 0.45 - t * 0.9) + Math.sin((i + j) * 0.07 + t * 0.6) + 3) / 6
            const idx = inn ? 5 + Math.floor(v * 4.99) : Math.floor(v * 4.2)
            const ch = RAMP[Math.min(9, idx)]
            if (ch !== ' ') ctx.fillText(ch, i * CW, j * CH)
          }
        }
      }
    }

    const loop = (now) => {
      raf = 0
      if (!on) return
      if (now - last > 42) {
        last = now
        draw(now / 1000)
      }
      raf = requestAnimationFrame(loop)
    }

    build()
    draw(2.2)
    if (still) return
    const io = new IntersectionObserver(([e]) => {
      on = e.isIntersecting
      if (on && !raf) raf = requestAnimationFrame(loop)
    }, { rootMargin: '80px' })
    io.observe(canvas)
    const ro = new ResizeObserver(() => { build(); draw(2.2) })
    ro.observe(canvas)
    // fonts load after first paint: rebuild the mask once they are ready
    document.fonts?.ready.then(() => { build(); draw(2.2) })
    return () => {
      io.disconnect()
      ro.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [still, word])

  return (
    <div className="ascii" aria-hidden="true">
      <canvas ref={cv} className="ascii__cv" />
    </div>
  )
}
