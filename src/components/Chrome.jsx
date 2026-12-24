import { useEffect, useRef, useState } from 'react'
import { chapters } from '../config/festData'
import { store, ticker } from '../lib/store'
import { isLite, onLiteChange, setLite } from '../lib/lite'
import { pulse } from '../lib/store'
import { setTheme, useTheme } from '../lib/theme'
import Magnetic from './Magnetic'

export const Mark = ({ size = 34 }) => (
  <img className="mark" src={`${import.meta.env.BASE_URL}brand/${size > 64 ? 'phoenix.webp' : 'phoenix-mark.png'}`} alt="" width={size} height={size} />
)

/** Top bar, left-edge signal rail (the DOM half of the red thread), chapter index. */
export default function Chrome() {
  const fill = useRef(null)
  const head = useRef(null)
  const label = useRef(null)
  const bar = useRef(null)
  const top = useRef(null)
  const [menu, setMenu] = useState(false)
  const [lite, setLiteState] = useState(isLite())
  const [active, setActive] = useState(0)
  const seen = useRef(false)
  const theme = useTheme()

  // Doomsday green <-> Scarlet Witch red: a wave of the new colour spreads from the button, and the site changes under it
  const flip = (e) => {
    const next = theme === 'witch' ? 'doom' : 'witch'
    if (store.reduced) return setTheme(next)
    const r = e.currentTarget.getBoundingClientRect()
    const x = r.left + r.width / 2
    const y = r.top + r.height / 2
    const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 20
    const veil = document.createElement('div')
    veil.className = 'veil'
    veil.style.background =
      next === 'witch'
        ? `radial-gradient(circle at ${x}px ${y}px, #FF4A5C 0%, #B3122A 22%, #4A0A16 55%, #17090C 80%)`
        : `radial-gradient(circle at ${x}px ${y}px, #5CFFA3 0%, #1FAE62 22%, #0B4A2A 55%, #0C1712 80%)`
    document.body.append(veil)
    veil.animate([{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${reach}px at ${x}px ${y}px)` }], { duration: 640, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }).onfinish = () => {
      veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: 'forwards' }).onfinish = () => veil.remove()
    }
    setTimeout(() => {
      setTheme(next)
      pulse(0, 0)
    }, 430)
  }

  useEffect(() => onLiteChange(setLiteState), [])

  useEffect(() => {
    const mark = () => top.current?.classList.toggle('is-scrolled', window.scrollY > 40)
    mark()
    window.addEventListener('scroll', mark, { passive: true })
    return () => window.removeEventListener('scroll', mark)
  }, [])

  useEffect(() => {
    let shown = -1
    const n = chapters.length - 1
    return ticker.add(() => {
      const p = Math.min(1, store.sc / n)
      if (fill.current) fill.current.style.transform = `scaleY(${p})`
      if (head.current) head.current.style.transform = `translate3d(0, ${p * 100}%, 0)`
      if (bar.current) bar.current.style.transform = `scaleX(${p})`
      const f = Math.floor(store.sc)
      // tall pinned sections (exploded view, travelling gallery) keep their label until nearly done
      const idx = Math.min(n, chapters[f]?.long && store.sc - f < 0.92 ? f : Math.round(store.sc))
      if (idx !== shown) {
        shown = idx
        setActive(idx)
      }
    })
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('menu-open', menu)
    if (!menu) return
    const esc = (e) => e.key === 'Escape' && setMenu(false)
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [menu])

  // the network gives a small pulse when you settle into a new chapter
  useEffect(() => {
    if (!seen.current) {
      seen.current = true
      return
    }
    if (store.reduced || active === 0) return
    const t = setTimeout(() => pulse(0, 0), 280)
    return () => clearTimeout(t)
  }, [active])

  const cur = chapters[active]

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>

      <header className="topbar" ref={top}>
        <a className="brand" href="#hero" aria-label="INVENTUM — back to the start" data-cursor="Top">
          <Mark size={48} />
          <span className="brand__word">INVENTUM</span>
        </a>
        <div className="topbar__right">
          <a className="pill mono pill--reg" href="#register">Register</a>
          <button
            type="button"
            className="pill mono pill--theme"
            aria-pressed={theme === 'witch'}
            onClick={flip}
            title={theme === 'witch' ? 'Switch to the emerald look' : 'Switch to the crimson look'}
            aria-label={theme === 'witch' ? 'Switch to the emerald look' : 'Switch to the crimson look'}
          >
            <i className="swatch" aria-hidden="true" />
            <span className="pill__t">{theme === 'witch' ? 'Emerald' : 'Crimson'}</span>
          </button>
          <button
            type="button"
            className="pill mono pill--lite"
            aria-pressed={lite}
            onClick={() => setLite(!lite)}
            title="Lite mode: a still background and fewer effects. Best for slow phones or data saver."
          >
            <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7z" fill="currentColor" /></svg>
            <span className="pill__t">Lite {lite ? 'on' : 'off'}</span>
          </button>
          <Magnetic
            className="pill pill--solid mono"
            aria-expanded={menu}
            aria-controls="chapter-menu"
            onClick={() => setMenu((m) => !m)}
          >
            {menu ? 'Close' : 'Index'}
          </Magnetic>
        </div>
      </header>

      <aside className="rail" aria-hidden="true">
        <div className="rail__track">
          <div ref={fill} className="rail__fill" />
          <div ref={head} className="rail__head"><i /></div>
        </div>
        <div className="rail__label mono">
          <b>{cur.index}</b> {cur.label}
        </div>
      </aside>
      <div className="mbar" aria-hidden="true"><div ref={bar} className="mbar__fill" /></div>

      <nav id="chapter-menu" className={`menu${menu ? ' is-open' : ''}`} aria-label="Chapters" aria-hidden={!menu} inert={!menu}>
        <ol>
          {chapters.map((c, i) => (
            <li key={c.id} style={{ '--i': i }}>
              <a href={`#${c.id}`} onClick={() => setMenu(false)} aria-current={i === active ? 'true' : undefined}>
                <span className="mono">{c.index}</span>
                <span className="menu__name">{c.label}</span>
              </a>
            </li>
          ))}
          <li style={{ '--i': chapters.length }}>
            <a href="#neuro-night" onClick={() => setMenu(false)}>
              <span className="mono">★</span>
              <span className="menu__name">Hackathon</span>
            </a>
          </li>
          <li style={{ '--i': chapters.length + 1 }}>
            <a href="#register" onClick={() => setMenu(false)}>
              <span className="mono">✎</span>
              <span className="menu__name">Register</span>
            </a>
          </li>
        </ol>
      </nav>
    </>
  )
}
