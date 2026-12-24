import { useEffect, useRef, useState } from 'react'
import { events, gallery as photos, CAT_COLOR } from '../config/festData'
import { store } from '../lib/store'
import { tint, useTheme } from '../lib/theme'
import ChapterHead from './ChapterHead'
import EventArt from './EventArt'

// real photographs once there are any; until then one empty viewfinder per event
const real = photos.filter((g) => g.src)
const hasReal = real.length > 0
const gallery = hasReal ? real : events.map((e) => ({ id: e.id, category: e.category, caption: e.name }))

function Pic({ g, i }) {
  if (g.src) return <img src={g.src} alt={g.alt || g.caption} loading="lazy" draggable="false" />
  return (
    <div className="finder" style={{ '--c': tint(CAT_COLOR[g.category]) }}>
      <EventArt id={g.id} />
      <i className="finder__marks" aria-hidden="true" />
      <span className="finder__no mono" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
    </div>
  )
}

/**
 * A row the visitor moves: swipe on a phone, drag or use the arrows on a computer. The frame in the middle
 * comes forward. The page itself never pins or gets hijacked, so normal scrolling stays smooth.
 */
export default function Gallery() {
  useTheme()
  const rail = useRef(null)
  const drag = useRef(null)
  const [at, setAt] = useState(0)
  const n = gallery.length

  useEffect(() => {
    const el = rail.current
    let raf = 0
    const paint = () => {
      raf = 0
      const mid = el.scrollLeft + el.clientWidth / 2
      let best = 0
      let bestD = Infinity
      for (let i = 0; i < el.children.length; i++) {
        const c = el.children[i]
        const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid)
        if (d < bestD) { bestD = d; best = i }
        const k = Math.min(1, d / c.offsetWidth)
        c.style.setProperty('--k', k.toFixed(3))
        c.style.setProperty('--s', Math.max(-1, Math.min(1, (c.offsetLeft + c.offsetWidth / 2 - mid) / c.offsetWidth)).toFixed(3))
      }
      setAt(best)
    }
    const ask = () => { raf ||= requestAnimationFrame(paint) }
    el.addEventListener('scroll', ask, { passive: true })
    window.addEventListener('resize', ask)
    // open with frames on both sides of the one in the middle
    const first = el.children[Math.min(n - 1, hasReal ? 0 : 4)]
    el.scrollLeft = first.offsetLeft + first.offsetWidth / 2 - el.clientWidth / 2
    paint()
    return () => {
      cancelAnimationFrame(raf)
      el.removeEventListener('scroll', ask)
      window.removeEventListener('resize', ask)
    }
  }, [])

  const go = (i) => {
    const el = rail.current
    const c = el.children[Math.max(0, Math.min(n - 1, i))]
    el.scrollTo({ left: c.offsetLeft + c.offsetWidth / 2 - el.clientWidth / 2, behavior: store.reduced ? 'auto' : 'smooth' })
  }

  // mouse drag; touch already swipes by itself
  const down = (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return
    drag.current = { x: e.clientX, left: rail.current.scrollLeft, moved: false }
  }
  const move = (e) => {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.x
    if (!d.moved && Math.abs(dx) > 4) {
      d.moved = true
      rail.current.classList.add('is-dragging')
      rail.current.setPointerCapture(e.pointerId)
    }
    if (d.moved) rail.current.scrollLeft = d.left - dx
  }
  const up = () => {
    const d = drag.current
    drag.current = null
    if (!d?.moved) return
    rail.current.classList.remove('is-dragging')
  }

  return (
    <section id="gallery" className="gallery chapter" aria-labelledby="gal-t">
      <div className="wrap">
        <ChapterHead art="gallery" index="06" kicker="Gallery — Captured moments" title={<span id="gal-t">Moments, in transit.</span>}>
          {hasReal ? 'Frames from the festival. Swipe or drag to move through them.' : 'One frame is waiting for every event. The photographs arrive after the fest.'}
        </ChapterHead>
      </div>
      <div className="glide" ref={rail} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} data-cursor="Drag">
        {gallery.map((g, i) => (
          <figure className={`glide__f${at === i ? ' is-on' : ''}`} key={g.id} tabIndex={0} onClick={() => go(i)} onFocus={() => go(i)}>
            <div className="glide__pic"><Pic g={g} i={i} /></div>
            <figcaption className="mono">{g.caption}</figcaption>
          </figure>
        ))}
      </div>
      <div className="wrap glide__bar">
        <button type="button" onClick={() => go(at - 1)} disabled={at === 0} aria-label="Previous frame">←</button>
        <span className="mono" aria-live="polite">{at + 1} / {n}</span>
        <button type="button" onClick={() => go(at + 1)} disabled={at === n - 1} aria-label="Next frame">→</button>
      </div>
    </section>
  )
}
