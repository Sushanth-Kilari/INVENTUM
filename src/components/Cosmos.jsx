import { useEffect, useRef } from 'react'
import { onTheme } from '../lib/theme'

/** Deep space behind everything: one canvas of stars painted once, plus two slow nebulae (one per universe). */
export default function Cosmos() {
  const ref = useRef(null)

  useEffect(() => {
    const c = ref.current
    let timer = 0
    let width = 0
    const paint = () => {
      width = window.innerWidth
      const w = (c.width = width)
      const h = (c.height = Math.max(window.innerHeight, window.screen?.height || 0))
      const g = c.getContext('2d')
      let seed = 11
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
      const n = w < 760 ? 240 : 520
      for (let i = 0; i < n; i++) {
        const r = rnd() ** 3 * 1.5 + 0.35
        const tone = rnd()
        g.fillStyle = tone < 0.12 ? '#6CF4A7' : tone < 0.26 ? '#F3D59A' : '#FFFFFF'
        g.globalAlpha = 0.25 + rnd() * 0.7
        g.beginPath()
        g.arc(rnd() * w, rnd() * h, r, 0, Math.PI * 2)
        g.fill()
      }
    }
    // phones resize on every toolbar slide, so only repaint when the width really changes
    const onResize = () => {
      clearTimeout(timer)
      timer = setTimeout(() => window.innerWidth !== width && paint(), 200)
    }
    paint()
    window.addEventListener('resize', onResize)
    const offTheme = onTheme(paint)
    return () => { window.removeEventListener('resize', onResize); clearTimeout(timer); offTheme() }
  }, [])

  return (
    <div className="cosmos" aria-hidden="true">
      <i className="cosmos__neb cosmos__neb--a" />
      <i className="cosmos__neb cosmos__neb--b" />
      <canvas ref={ref} />
    </div>
  )
}
