import { useEffect, useRef, useState } from 'react'
import { categories } from '../config/festData'
import { store, ticker } from '../lib/store'
import { diveOrder, goToStop, backToIndex } from '../lib/dive'
import { pass, usePass } from '../lib/pass'
import { ditherBurst } from '../lib/dither'
import { playTick } from '../lib/sound'
import EventModal from './EventModal'
import Tba from './Tba'
import Crew from './Crew'

const N = diveOrder.length
const clamp = (x) => Math.min(1, Math.max(0, x))
const sm = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

/**
 * THE DIVE — a tall track with a sticky stage. Native scrolling flies the camera
 * from one event node to the next; each stop holds long enough to read.
 */
export default function Dive() {
  const root = useRef(null)
  const [stop, setStop] = useState(0)
  const [open, setOpen] = useState(null)
  const { ids } = usePass()

  useEffect(() => {
    const el = root.current
    const off = ticker.add(() => {
      const r = el.getBoundingClientRect()
      const vh = window.innerHeight
      const on = clamp((vh * 0.85 - r.top) / (vh * 0.7)) * clamp((r.bottom - vh * 0.15) / (vh * 0.7))
      const f = clamp(-r.top / Math.max(1, r.height - vh)) * (N - 1)
      const i = Math.min(N - 2, Math.floor(f))
      const s = N > 1 ? i + sm(0.3, 0.7, f - i) : 0
      const near = Math.round(s)
      store.dive.on = on
      store.dive.s = s
      store.dive.cat = on > 0.05 ? diveOrder[near].cat : -1
      setStop((p) => (p === near ? p : near))
    })
    return () => {
      off()
      store.dive.on = 0
      store.dive.cat = -1
    }
  }, [])

  const e = diveOrder[stop]
  const inPass = ids.includes(e.id)
  const facts = [
    ['Format', e.participation],
    ['Team', e.teamSize],
    ['When', [e.date, e.time].filter(Boolean).join(' · ') || null],
    ['Where', e.venue],
  ]

  return (
    <section id="dive" className="dive" ref={root} style={{ '--n': N }} aria-label="The dive: events one by one">
      <div className="dive__stage">
        <div className="dive__top">
          <div className="dive__lead">
            <button type="button" className="btn dive__up" onClick={backToIndex} data-cursor="Index" aria-label="Back to the Doom Core">
              <span aria-hidden="true">↑</span><span className="dive__up-t"> Doom Core</span>
            </button>
          </div>
          <p className="mono dive__cat" key={e.cat}>
            <span>{String(e.cat + 1).padStart(2, '0')}</span> {e.catLabel}
          </p>
          <p className="mono dive__count">
            {String(stop + 1).padStart(2, '0')} <i>/</i> {String(N).padStart(2, '0')}
          </p>
        </div>

        <article className="dive__card" key={e.id} data-tone={e.cat % 2 ? 'alt' : 'prime'} aria-live="polite">
          <p className="mono dive__nth">{e.catLabel} · {e.nth} of {e.of}{e.placeholder && <em className="badge">Placeholder</em>}</p>
          <h3 className="dive__name">{e.name}</h3>
          <p className="dive__desc">{e.tagline || e.description || 'Event details will appear here once they are confirmed.'}</p>

          <dl className="dive__facts">
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt className="mono">{k}</dt>
                <dd><Tba v={v} label="TBA" /></dd>
              </div>
            ))}
          </dl>

          <Crew event={e} compact />

          <div className="dive__actions">
            <button type="button" className={`btn${inPass ? ' btn--solid' : ''}`} aria-pressed={inPass} onClick={(ev) => { pass.toggle(e.id); playTick(2); if (!inPass) ditherBurst(ev.clientX, ev.clientY, 150) }}>
              {inPass ? 'In my pass ✓' : 'Add to my pass +'}
            </button>
            {e.registerUrl && (
              <a className="btn btn--solid" href={e.registerUrl} target="_blank" rel="noopener noreferrer">Register <span aria-hidden="true">↗</span></a>
            )}
            <button type="button" className="btn dive__more" onClick={() => setOpen(e)}>Full details</button>
          </div>
        </article>

        <div className="dive__bottom">
          <ol className="dive__dots" aria-label="Jump to an event">
            {diveOrder.map((d, i) => (
              <li key={d.id} className={d.cat !== diveOrder[i - 1]?.cat ? 'is-first' : ''}>
                <button type="button" className={i === stop ? 'is-on' : ''} aria-label={`${d.catLabel}: ${d.name}`} aria-current={i === stop ? 'step' : undefined} onClick={() => goToStop(i)} />
              </li>
            ))}
          </ol>
          <p className="mono dive__hint">Keep scrolling to fly to the next event</p>
          <button type="button" className="btn dive__surface" onClick={backToIndex} data-cursor="Index" aria-label="Back to the Doom Core">
            <span aria-hidden="true">↑</span> <span className="dive__surface-n">Doom </span>Core
          </button>
        </div>
      </div>

      {open && <EventModal event={open} onClose={() => setOpen(null)} />}
    </section>
  )
}
