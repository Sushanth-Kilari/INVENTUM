import { useCallback, useEffect, useRef, useState } from 'react'
import { categories, events, CAT_COLOR } from '../config/festData'
import { tint, useTheme } from '../lib/theme'
import { useStill } from '../hooks/useStill'
import EventArt from './EventArt'
import EventModal from './EventModal'

/** these two get a double-size poster; the other eight fill the grid around them */
const LEAD = new Set(['mr-mrs', 'hackathon'])

const aim = (e) => {
  const r = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`)
  e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`)
}

const WORDS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve']
const word = (n) => WORDS[n] || String(n)

/** Every event as a poster: the quick way to see what is on. Tap one for its details. */
export default function Lineup() {
  useTheme()
  const [open, setOpen] = useState(null)
  const close = useCallback(() => setOpen(null), [])
  // a poster moves only while it is near the middle of the screen
  const grid = useRef(null)
  const still = useStill()
  useEffect(() => {
    if (still) return
    const cards = [...grid.current.children]
    const io = new IntersectionObserver((en) => en.forEach((e) => e.target.classList.toggle('is-live', e.isIntersecting)), { rootMargin: '-22% 0px -22% 0px' })
    cards.forEach((c) => io.observe(c))
    return () => { io.disconnect(); cards.forEach((c) => c.classList.remove('is-live')) }
  }, [still])

  return (
    <section id="lineup" className="lineup" aria-labelledby="lineup-t">
      <div className="wrap">
        <header className="lineup__head">
          <h2 id="lineup-t" className="lineup__t rv" data-reveal>{word(events.length)} events. One fest.</h2>
          <p className="rv" data-reveal>Tap a poster for the details.</p>
        </header>
        <ul className="lineup__grid" ref={grid}>
          {events.map((e, i) => (
            <li key={e.id} className={`rv${LEAD.has(e.id) ? ' is-lead' : ''}`} data-reveal style={{ '--d': `${(i % 4) * 80}ms`, '--c': tint(CAT_COLOR[e.category] || '#4BEFA0') }}>
              <button type="button" className="bill" onClick={() => setOpen(e)} onPointerMove={aim} data-cursor="Open">
                <EventArt id={e.id} className="bill__art" />
                <span className="bill__txt">
                  <span className="bill__cat">{categories.find((c) => c.id === e.category)?.label}</span>
                  <span className="bill__name">{e.name}</span>
                  <span className="bill__when">{e.date || 'Date to be announced'}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {open && <EventModal event={open} onClose={close} />}
    </section>
  )
}
