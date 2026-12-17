import { useEffect, useMemo, useRef, useState } from 'react'
import { categories, events } from '../config/festData'
import { store, pulse } from '../lib/store'
import { playTick } from '../lib/sound'
import { diveIntoCategory, diveToEvent } from '../lib/dive'
import ChapterHead from './ChapterHead'
import EventModal from './EventModal'
import Tba from './Tba'
import NeuralCore from './NeuralCore'

export default function NeuralIndex() {
  const cats = useMemo(() => categories.map((c, i) => ({ ...c, i })), [])
  const [cat, setCat] = useState(null)
  // the "which event is your vibe?" quiz asks the index to open a category
  useEffect(() => {
    const on = (e) => { setCat(e.detail); store.category = e.detail }
    window.addEventListener('inventum:category', on)
    return () => window.removeEventListener('inventum:category', on)
  }, [])
  const [open, setOpen] = useState(null)
  const [warp, setWarp] = useState(false) // the observatory lights up while you fly
  const graph = useRef(null)

  /** Light the observatory, then fly into the node you tapped. */
  const launch = (c, ev) => {
    const reduced = store.reduced
    if (!reduced) {
      setWarp(true)
      setTimeout(() => setWarp(false), 1400)
    }
    store.warpTone = (ev ? ev.cat.i : c.i) % 2 ? 'alt' : 'prime'
    const el = graph.current?.querySelector(ev ? `[data-ev="${ev.id}"]` : `[data-cat="${c.id}"]`)
    const r = el?.getBoundingClientRect()
    const origin = r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : undefined
    if (!reduced && el) {
      // anticipation: the node squeezes, then swells, an instant before the flight begins
      el.dataset.launch = '1'
      setTimeout(() => delete el.dataset.launch, 520)
    }
    if (!reduced && navigator.vibrate) navigator.vibrate(10)
    setTimeout(() => (ev ? diveToEvent(ev.id, origin) : diveIntoCategory(c.id, origin)), reduced ? 0 : 190)
  }

  /** Opening a node filters the list and stays put, so its events can be seen on the core. */
  const take = (id, e) => {
    const next = id === cat ? null : id
    setCat(next)
    store.category = next
    playTick(next ? cats.findIndex((c) => c.id === id) : 0)
    if (e?.clientX != null) pulse((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1))
  }
  /** Tapping an event on the core opens its details right there. */
  const goEvent = (ev) => {
    setCat(ev.category)
    store.category = ev.category
    playTick(1)
    setOpen(events.find((e) => e.id === ev.id))
  }
  const shown = cat ? events.filter((e) => e.category === cat) : events
  const active = cats.find((c) => c.id === cat)
  const allPlaceholder = events.every((e) => e.placeholder)

  return (
    <section id="events" className="index chapter" aria-labelledby="index-t">
      <div className="wrap">
        <ChapterHead av="events" index="02" kicker="Events — Explore the network" title={<span id="index-t">The Doom Core</span>}>
          Ten events, four powers, one core. Tap a power to see its events, open one for the details and add it to your pass.
        </ChapterHead>

        {allPlaceholder && (
          <p className="notice mono rv" data-reveal>
            <i className="chip__dot" /> Lineup in progress — event slots below are placeholders until the official details are announced.
          </p>
        )}

        <div className="index__chips" role="group" aria-label="Filter events by category">
          <button type="button" className="tag mono" aria-pressed={!cat} onClick={(e) => cat && take(cat, e)} data-cursor="All">
            All <sup>{events.length}</sup>
          </button>
          {cats.map((c) => (
            <button
              type="button"
              key={c.id}
              className="tag mono"
              aria-pressed={cat === c.id}
              onClick={(e) => take(c.id, e)}
            >
              {c.short} <sup>{events.filter((e) => e.category === c.id).length}</sup>
            </button>
          ))}
        </div>

        <div className={`index__stage${cat ? ' has-active' : ''}`}>
          <NeuralCore innerRef={graph} cat={cat} onPick={take} onEvent={goEvent} onAll={(e) => cat && take(cat, e)} />

          <aside className="index__panel" aria-live="polite">
            <p className="mono index__panel-k">
              {active ? active.label : 'All categories'} <span>· {shown.length} {shown.length === 1 ? 'event' : 'events'}</span>
            </p>
            <p className="index__panel-b">{active ? active.blurb : 'Tap a power on the core, or open an event from this list.'}</p>
            {active && (
              <button type="button" className="btn btn--solid" onClick={() => launch(active)}>
                Dive into {active.short} <span aria-hidden="true">↓</span>
              </button>
            )}
            <ul className="index__list">
              {shown.map((e, i) => (
                <li key={e.id} style={{ '--i': i }}>
                  <button type="button" onClick={() => setOpen(e)} data-cursor="Open">
                    <span className="mono">{String(i + 1).padStart(2, '0')}</span>
                    <span className="index__name">{e.name}</span>
                    <span className="index__meta mono">
                      <Tba v={e.date} label="Date TBA" />
                    </span>
                    <span aria-hidden="true" className="index__arrow">→</span>
                  </button>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </div>

      {open && <EventModal event={open} onClose={() => setOpen(null)} />}
    </section>
  )
}
