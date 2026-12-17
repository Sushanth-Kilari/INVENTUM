import { useState } from 'react'
import { hunt } from '../config/festData'
import { pulse } from '../lib/store'
import { playTick } from '../lib/sound'
import Tba from './Tba'

const KEY = 'inventum:hunt'
const load = () => {
  try {
    const ids = hunt.words.map((w) => w.id)
    return (JSON.parse(localStorage.getItem(KEY)) || []).filter((id) => ids.includes(id))
  } catch {
    return []
  }
}

/** A quiet word hunt: read the page, find the words, submit them. No points, no ranks. */
export default function Hunt() {
  const [found, setFound] = useState(load)
  const [val, setVal] = useState('')
  const [msg, setMsg] = useState(null)
  const total = hunt.words.length
  const done = found.length === total

  const submit = (e) => {
    e.preventDefault()
    const w = val.trim().toLowerCase()
    if (!w) return
    const hit = hunt.words.find((x) => x.answer === w)
    if (!hit) return setMsg({ ok: false, t: 'Not one of the words. Look closer at the headings.' })
    if (found.includes(hit.id)) return setMsg({ ok: true, t: `“${w}” is already in your list.` })
    const next = [...found, hit.id]
    setFound(next)
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {}
    setVal('')
    setMsg({ ok: true, t: `“${w}” — yes! That's ${next.length} of ${total}.` })
    pulse(0, 0)
    playTick(next.length)
  }

  return (
    <section className="hunt" aria-labelledby="hunt-t">
      <p className="mono hunt__k">A small hunt</p>
      <h3 id="hunt-t" className="hunt__t">{total} words are hiding in this page.</h3>
      <p className="hunt__p">One per chapter, sitting in plain sight in the headings and copy. Read the clues, find the words, submit them below.</p>

      <div className="vs" role="img" aria-label={`${found.length} of ${total} found`}>
        <span className="mono vs__n">{found.length}/{total}</span>
        <span className="vs__bar" aria-hidden="true"><i className="vs__fill" style={{ width: `${(found.length / total) * 100}%` }} /></span>
      </div>

      <ol className="hunt__clues">
        {hunt.words.map((w, i) => {
          const ok = found.includes(w.id)
          return (
            <li key={w.id} className={ok ? 'is-found' : ''}>
              <span className="mono">{String(i + 1).padStart(2, '0')}</span>
              <span>{w.clue}</span>
              <b className="mono">{ok ? w.answer : '—'}</b>
            </li>
          )
        })}
      </ol>

      <form className="hunt__form" onSubmit={submit}>
        <label className="mono" htmlFor="hunt-in">Your word</label>
        <input id="hunt-in" value={val} onChange={(e) => setVal(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck="false" placeholder="type a word…" />
        <button type="submit" className="btn btn--solid">Submit</button>
      </form>
      <p className={`hunt__msg mono${msg ? (msg.ok ? ' ok' : ' no') : ''}`} role="status">
        {msg ? msg.t : `${found.length} of ${total} found`}
      </p>

      {done && (
        <p className="hunt__done">
          All {total} found. <Tba v={hunt.reward} label="Reward details to be announced" /> Show this screen to a coordinator.
        </p>
      )}
    </section>
  )
}
