/**
 * Liquid hover: elements marked data-liquid get a soft, wobbling ripple on hover. One shared SVG filter
 * (see App.jsx); only the hovered element carries it, and its strength eases in and out. No-op on touch.
 */
import { store } from './store'
import { isLite } from './lite'

export function initLiquid() {
  const map = document.getElementById('liquid-map')
  const turb = document.getElementById('liquid-turb')
  if (!map || !turb) return () => {}
  let el = null
  let cur = 0
  let tgt = 0
  let raf = 0

  const loop = (t) => {
    cur += (tgt - cur) * 0.12
    map.setAttribute('scale', cur.toFixed(1))
    turb.setAttribute('baseFrequency', `${(0.012 + Math.sin(t / 900) * 0.004).toFixed(4)} ${(0.018 + Math.cos(t / 1100) * 0.004).toFixed(4)}`)
    if (tgt === 0 && cur < 0.4) {
      el?.classList.remove('is-liquid')
      el = null
      map.setAttribute('scale', '0')
      raf = 0
      return
    }
    raf = requestAnimationFrame(loop)
  }
  const over = (e) => {
    if (!store.fine || store.reduced || isLite()) return
    const t = e.target.closest?.('[data-liquid]')
    if (!t || t === el) return
    el?.classList.remove('is-liquid')
    el = t
    el.classList.add('is-liquid')
    tgt = 26
    if (!raf) raf = requestAnimationFrame(loop)
  }
  const out = (e) => {
    if (!el || el.contains(e.relatedTarget)) return
    tgt = 0
  }
  window.addEventListener('pointerover', over, { passive: true })
  window.addEventListener('pointerout', out, { passive: true })
  return () => {
    window.removeEventListener('pointerover', over)
    window.removeEventListener('pointerout', out)
    cancelAnimationFrame(raf)
  }
}
