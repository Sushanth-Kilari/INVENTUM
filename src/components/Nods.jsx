import { useRef, useState } from 'react'
import { store } from '../lib/store'
import { tint, useTheme } from '../lib/theme'

/**
 * The road to INVENTUM, one card per step. Only the two fest days are dated; the rest say TBA until the
 * organisers confirm them. Flip them all to see every step. Dates go in `y`, text in `nod` and `fest`.
 */
const FILMS = [
  { y: 'NOW', t: 'Registrations open', c: '#86FFB8', icon: 'M12 26l8 8L36 14', nod: 'One Google Form for every year of study.', fest: 'Tap Register and sign up.' },
  { y: 'TBA', t: 'Event details', c: '#C4D8D0', icon: 'M10 14h28M10 24h28M10 34h18', nod: 'Formats, rules and coordinators are added to every event.', fest: 'Choose what you will play.' },
  { y: 'TBA', t: 'Final schedule', c: '#E2B866', icon: 'M24 8a16 16 0 1 0 .1 0M24 16v9l6 4', nod: 'Timings appear on the timeline as soon as they are confirmed.', fest: 'Plan your two days.' },
  { y: '4 JAN', t: 'Neuro-Night', c: '#C9A2FF', icon: 'M30 10A15 15 0 1 0 38 30A13 13 0 0 1 30 10Z', nod: 'The 20-hour hackathon, from 12 noon to 8 AM the next day.', fest: 'Register by 2 January.' },
  { y: '7 JAN', t: 'Day 1', c: '#86FFE0', icon: 'M14 8v34M14 10h22l-5 8l5 8H14', nod: 'The first main day of INVENTUM 2K27.', fest: 'See you on campus.' },
  { y: '8 JAN', t: 'Day 2', c: '#2FE07A', icon: 'M24 6l5 12h13l-10 8l4 13l-12-8l-12 8l4-13l-10-8h13Z', nod: 'The second and last day of the fest.', fest: 'Make it count.' },
]

export default function Nods() {
  useTheme() // repaint the film colours when the theme changes
  const rail = useRef(null)
  const [open, setOpen] = useState(() => new Set())
  const [now, setNow] = useState(null)

  const flip = (i) => {
    setNow((cur) => (cur === i ? null : i))
    setOpen((s) => (s.has(i) ? s : new Set(s).add(i)))
  }
  const slide = (dir) => rail.current?.scrollBy({ left: dir * rail.current.clientWidth * 0.8, behavior: store.reduced ? 'auto' : 'smooth' })
  const all = open.size === FILMS.length

  return (
    <section className="nods" aria-labelledby="nods-t">
      <div className="wrap">
        <p className="nods__k mono">Milestones</p>
        <h2 id="nods-t" className="nods__t">The road to INVENTUM.</h2>
        <div className="nods__bar mono">
          <span aria-live="polite">{all ? `All ${FILMS.length} steps seen. See you there.` : `Flipped ${open.size} of ${FILMS.length} · tap a card`}</span>
          <span className="nods__meter" aria-hidden="true"><i style={{ width: `${(open.size / FILMS.length) * 100}%` }} /></span>
          <button type="button" onClick={() => slide(-1)} aria-label="Earlier steps">←</button>
          <button type="button" onClick={() => slide(1)} aria-label="Later steps">→</button>
        </div>
      </div>
      <ul className="nods__rail" ref={rail}>
        {FILMS.map((f, i) => (
          <li key={f.t} style={{ '--c': tint(f.c) }}>
            <button type="button" className={`reel${now === i ? ' is-flipped' : ''}${open.has(i) ? ' is-seen' : ''}`} aria-pressed={now === i} onClick={() => flip(i)} data-cursor="Flip">
              <span className="reel__face reel__front" aria-hidden={now === i}>
                <span className="reel__y mono">{f.y}</span>
                <svg viewBox="0 0 48 48" aria-hidden="true"><path d={f.icon} /></svg>
                <span className="reel__t">{f.t}</span>
              </span>
              <span className="reel__face reel__back" aria-hidden={now !== i}>
                <span className="reel__nod">{f.nod}</span>
                <span className="reel__fest mono">{f.fest}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
