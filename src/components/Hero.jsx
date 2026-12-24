import { useEffect, useRef } from 'react'
import { fest } from '../config/festData'
import { store, ticker } from '../lib/store'
import Magnetic from './Magnetic'
import Countdown from './Countdown'
import WorldTree from './WorldTree'
import Crest from './Crest'

const LETTERS = fest.name.split('')

export default function Hero() {
  const letters = useRef([])
  const root = useRef(null)

  // kinetic title: letters lean toward / light up near the pointer (transform + colour only, no reflow)
  useEffect(() => {
    if (!store.fine || store.reduced) return
    const cache = { rects: [], at: 0 }
    return ticker.add(() => {
      if (store.sc > 0.9) return
      const now = performance.now()
      if (now - cache.at > 400) {
        cache.rects = letters.current.map((l) => l.getBoundingClientRect())
        cache.at = now
      }
      const { px, py, on } = store.ptr
      letters.current.forEach((el, i) => {
        const r = cache.rects[i]
        if (!r) return
        const dx = px - (r.left + r.width / 2)
        const dy = py - (r.top + r.height / 2)
        const d = Math.hypot(dx, dy)
        const prox = on ? Math.max(0, 1 - d / 320) : 0
        el.style.setProperty('--p', prox.toFixed(3))
      })
    })
  }, [])

  return (
    <section id="hero" className="hero" ref={root} aria-labelledby="hero-title">
      <div className="portal" aria-hidden="true">
        <WorldTree />
      </div>
      <Crest />
      <div className="hero__top mono rv" data-reveal>
        <span>{fest.department}</span>
        <span className="hero__sep" />
        <span>{fest.institution} — Visakhapatnam</span>
      </div>

      <div className="hero__main">
        <h1 id="hero-title" className="hero__title" aria-label={fest.name}>
          {LETTERS.map((ch, i) => (
            <span key={i} className="hero__cell" aria-hidden="true">
                <span className="hero__l" ref={(el) => (letters.current[i] = el)} style={{ '--n': i, '--k': (i / (LETTERS.length - 1)).toFixed(3) }}>
                  {ch}
                </span>
            </span>
          ))}
        </h1>

        <div className="hero__foot">
          <p className="hero__tag" data-reveal aria-label={fest.tagline}>
            <svg className="hero__zap" viewBox="0 0 120 14" aria-hidden="true" focusable="false">
              <path d="M0 7 L30 7 L38 1 L46 13 L54 3 L60 9 L66 7 L120 7" />
            </svg>
            {fest.tagline.split(' ').map((w, i, a) => (
              <span key={i} aria-hidden="true" className={i === 1 ? 'tag-w tag-w--storm' : i === a.length - 1 ? 'tag-w tag-w--alt' : 'tag-w'}>
                {w}
                {i < a.length - 1 ? (i === a.length - 2 ? '\u00A0' : ' ') : ''}
              </span>
            ))}
          </p>
          <div className="hero__cta" data-reveal>
            <Magnetic as="a" href="#anatomy" className="btn ooze" data-cursor="Enter">
              <span className="ooze__goo" aria-hidden="true">{[0, 1, 2, 3, 4, 5].map((k) => <i key={k} style={{ '--k': k }} />)}</span>
              <span className="ooze__t">
                <svg className="btn__bolt" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M13.5 1 4 14h6l-1.5 9L20 9h-6.5z" /></svg>
                Explore the Experience
              </span>
            </Magnetic>
            <Magnetic as="a" href="#lineup" className="btn" data-cursor="Events">
              Discover Events <span aria-hidden="true">→</span>
            </Magnetic>
          </div>
          <div className="hero__meta" data-reveal>
            <Countdown />
          </div>
        </div>
      </div>
    </section>
  )
}
