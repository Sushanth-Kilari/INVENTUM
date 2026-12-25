import ChapterHead from './ChapterHead'
import { registrationForms, hackathon, events } from '../config/festData'

/**
 * Registration cards, one per year of study. Nothing is collected on this site: the button simply opens
 * the form, and the form's confirmation message links back here with ?registered=<year>.
 */
const done = (() => {
  if (typeof window === 'undefined') return null
  const v = new URLSearchParams(window.location.search).get('registered')
  return v ? registrationForms.find((f) => String(f.year) === v) || { label: '' } : null
})()

/** Points each card's spotlight at the cursor (or finger). */
const aim = (e) => {
  const r = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`)
  e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`)
}

/** The year's form button once its link is set; until then the card just says TBA. */
function YearButton({ form }) {
  const move = (e) => {
    const el = e.currentTarget
    const r = el.getBoundingClientRect()
    const x = e.clientX - r.left
    const y = e.clientY - r.top
    el.style.setProperty('--bx', `${x}px`)
    el.style.setProperty('--by', `${y}px`)
    el.style.setProperty('--tx', `${((x / r.width) - 0.5) * 8}px`)
    el.style.setProperty('--ty', `${((y / r.height) - 0.5) * 6}px`)
  }
  const leave = (e) => {
    e.currentTarget.style.setProperty('--tx', '0px')
    e.currentTarget.style.setProperty('--ty', '0px')
  }
  const inner = (label) => (
    <>
      <i className="reg__fill" aria-hidden="true" />
      <span className="reg__lbl">{label}</span>
      <span className="reg__arr" aria-hidden="true">→</span>
    </>
  )
  if (form.url) {
    return (
      <a className="btn reg__go" href={form.url} onPointerMove={move} onPointerLeave={leave}>
        {inner('Register')}
      </a>
    )
  }
  return <p className="reg__tba mono">TBA</p>
}

export default function Register() {
  return (
    <section id="register" className="reg chapter" aria-labelledby="reg-t" tabIndex={-1}>
      <div className="wrap">
        <ChapterHead art="register" index="✎" kicker="Registration — Take your place" title={<span id="reg-t">Register.</span>}>
          Registration for the fest is open. One Google Form for every year of study: pick your year to open it.
        </ChapterHead>

        {done && (
          <p className="reg__thanks" role="status">
            <span aria-hidden="true">✓</span> Thanks{done.label ? `, ${done.label.toLowerCase()} registration` : ''} received. Welcome back to INVENTUM, keep an eye here for updates.
          </p>
        )}

        <ul className="reg__grid">
          {registrationForms.map((f) => (
            <li key={f.year} className="reg__card" data-y={f.year} onPointerMove={aim}>
              <i className="reg__fx" aria-hidden="true" />
              <b className="reg__big" aria-hidden="true">{f.year}</b>
              <span className="reg__no mono" aria-hidden="true">{String(f.year).padStart(2, '0')}</span>
              <h3 className="reg__y">{f.label}</h3>
              <p className="reg__n">Year {f.year} · Google Form</p>
              <YearButton form={f} />
            </li>
          ))}
        </ul>

        <div className="reg__own rv" data-reveal>
          <h3>Every event has its own form</h3>
          <ul>
            {events.filter((e) => e.registerUrl && e.id !== 'hackathon').map((e) => (
              <li key={e.id}>
                <a href={e.registerUrl} target="_blank" rel="noopener noreferrer">
                  <b>{e.name} <span aria-hidden="true">↗</span></b>
                  <span>{[e.date, e.participation].filter(Boolean).join(' · ')}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <p className="reg__hack rv" data-reveal>
          <span><b>{hackathon.name}, the hackathon,</b> has its own registration. Last date: {hackathon.lastDate}.</span>
          <a className="btn" href="#neuro-night">See the hackathon <span aria-hidden="true">→</span></a>
        </p>
      </div>
    </section>
  )
}
