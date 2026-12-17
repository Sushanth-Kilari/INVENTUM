import { useEffect, useRef } from 'react'
import { store, ticker } from '../lib/store'

/** Desktop-only trailing ring. The native cursor is never hidden. */
export default function Cursor() {
  const ring = useRef(null)
  const label = useRef(null)
  useEffect(() => {
    if (!store.fine || store.reduced) return
    const el = ring.current
    let x = -100
    let y = -100
    let tx = -100
    let ty = -100
    const over = (e) => {
      const t = e.target.closest?.('a, button, [data-cursor], input, textarea, summary')
      el.classList.toggle('is-hot', !!t)
      const txt = t?.getAttribute?.('data-cursor') || ''
      label.current.textContent = txt
      el.classList.toggle('has-label', !!txt)
    }
    window.addEventListener('pointerover', over, { passive: true })
    const stop = ticker.add((dt) => {
      tx = store.ptr.px
      ty = store.ptr.py
      const k = 1 - Math.exp(-dt * 16)
      x += (tx - x) * k
      y += (ty - y) * k
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`
      el.style.opacity = store.ptr.on ? '1' : '0'
      el.classList.toggle('is-alt', store.ptr.x > 0.05) // the left half of the screen, the right half
    })
    return () => {
      stop()
      window.removeEventListener('pointerover', over)
    }
  }, [])
  if (!store.fine) return null
  return (
    <div ref={ring} className="cursor" aria-hidden="true">
      <span className="cursor__ring" />
      <span ref={label} className="cursor__label mono" />
    </div>
  )
}
