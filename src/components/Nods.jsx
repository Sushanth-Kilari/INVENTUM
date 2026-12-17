import { useRef, useState } from 'react'
import { store } from '../lib/store'
import { tint, useTheme } from '../lib/theme'

/**
 * The road to Doomsday, one card per stop: an original little drawing and a nod in our own words.
 * Flip them all to earn the title. No film stills, logos or dialogue.
 */
const FILMS = [
  { y: 2012, t: 'The Avengers', c: '#86FFB8', icon: 'M24 6L40 40H8ZM15 29h18', nod: 'Six strangers, one invasion, and a long argument first.', fest: 'Find your team before day one.' },
  { y: 2015, t: 'Age of Ultron', c: '#C4D8D0', icon: 'M14 10h20v24l-10 8l-10-8ZM18 20l4 2M30 20l-4 2M20 31h8', nod: 'An AI built to keep the peace decides people are the problem.', fest: 'Test your models. Please.' },
  { y: 2016, t: 'Civil War', c: '#E2B866', icon: 'M24 6v36M20 10L8 14v14q2 8 12 12M28 10l12 4v14q-2 8-12 12', nod: 'Two friends, two opinions, one very wrecked airport.', fest: 'Debate round, anyone?' },
  { y: 2018, t: 'Infinity War', c: '#F3CBA8', icon: 'M12 24c0-9 9-9 12 0s12 9 12 0s-9-9-12 0s-12 9-12 0Z', nod: 'Half of everything goes in one snap.', fest: 'Save your work often.' },
  { y: 2019, t: 'Endgame', c: '#86FFE0', icon: 'M24 8a16 16 0 1 1-14 8M10 8v8h8M24 15v10l7 5', nod: 'Five years later, they go back through time to fix it.', fest: 'You get two days. Use them.' },
  { y: 2025, t: 'Thunderbolts*', c: '#C8F25A', icon: 'M27 4L12 27h10l-4 17l19-25H26Z', nod: 'A team of misfits nobody asked for, who turn out alright.', fest: 'Every team is welcome.' },
  { y: 2025, t: 'The Fantastic Four: First Steps', c: '#E5884A', icon: 'M16 16a5 5 0 1 0 .1 0M32 16a5 5 0 1 0 .1 0M16 32a5 5 0 1 0 .1 0M32 32a5 5 0 1 0 .1 0', nod: 'A family from a retro future faces something that eats worlds.', fest: 'Bring your own crew of four.' },
  { y: 2026, t: 'Avengers: Doomsday', c: '#2FE07A', icon: 'M24 5l17 10v18L24 43L7 33V15ZM24 24v-11M24 24l-6-5', nod: 'The one where worlds collide. No spoilers here.', fest: 'Our own doomsday is 7 January.' },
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
        <p className="nods__k mono">Incursion archive</p>
        <h2 id="nods-t" className="nods__t">The road to Doomsday.</h2>
        <div className="nods__bar mono">
          <span aria-live="polite">{all ? `All ${FILMS.length} found. Nothing gets past you.` : `Flipped ${open.size} of ${FILMS.length} · tap a card`}</span>
          <span className="nods__meter" aria-hidden="true"><i style={{ width: `${(open.size / FILMS.length) * 100}%` }} /></span>
          <button type="button" onClick={() => slide(-1)} aria-label="Earlier films">←</button>
          <button type="button" onClick={() => slide(1)} aria-label="Later films">→</button>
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
