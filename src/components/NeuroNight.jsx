import { hackathon as h } from '../config/festData'
import ChapterHead from './ChapterHead'

/** One line icon per theme, in a 24 x 24 box. */
const ICON = {
  med: 'M12 20C5 15 3 11.500 3 8.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 9 1.500C21 11.500 19 15 12 20ZM6 11h3l1.500-3l2.500 6l1.500-3H18',
  agri: 'M12 21V10M12 13C6 13 4 10 4 5C9 5 12 7 12 13ZM12 11C12 6 15 3.500 20 3.500C20 9 17 11 12 11ZM7 21H17',
  city: 'M3 21H21M5 21V10H10V21M10 21V4H16V21M16 21V12H20V21M12.500 8H13.500M12.500 12H13.500M12.500 16H13.500M7 14H8M7 17H8',
  edu: 'M2 9L12 4L22 9L12 14ZM6 11.500V16C9 19 15 19 18 16V11.500M22 9V15',
  fin: 'M12 3L20 6V12C20 17 16.500 20 12 21.500C7.500 20 4 17 4 12V6ZM9.500 11H14.500V15H9.500ZM10.500 11V9.500A1.500 1.500 0 0 1 13.500 9.500V11',
  eye: 'M2 12C5 7 8.500 5 12 5S19 7 22 12C19 17 15.500 19 12 19S5 17 2 12ZM15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12ZM2 5V2H5M22 5V2H19M2 19V22H5M22 19V22H19',
}

/** "9 days left", worked out in the visitor's browser; nothing once the last date has passed. */
function left() {
  const ms = new Date(h.lastDateAt) - Date.now()
  if (!(ms > 0)) return null
  const d = Math.floor(ms / 864e5)
  return d ? `${d} ${d === 1 ? 'day' : 'days'} left` : 'closes today'
}

const Join = ({ children = 'Register your team' }) => (
  <a className="btn btn--solid" href={h.registerUrl} target="_blank" rel="noopener noreferrer">{children} <span aria-hidden="true">↗</span></a>
)

/** The hackathon has its own dates, fees and registration page, so it gets its own section. All text comes from festData. */
export default function NeuroNight() {
  const remaining = left()
  return (
    <section id="neuro-night" className="nn chapter" aria-labelledby="nn-t">
      <div className="nn__floor" aria-hidden="true" />
      <div className="wrap">
        <ChapterHead art="neuro" index="★" kicker={`Hackathon — ${h.dateLabel}`} title={<span id="nn-t">{h.name}</span>}>
          <b className="nn__level">{h.level}</b> {h.intro}
        </ChapterHead>

        <div className="nn__cta rv" data-reveal>
          <Join />
          <p>Last date to register: <b>{h.lastDate}</b>{remaining && <> <span className="nn__left">{remaining}</span></>}</p>
        </div>

        <dl className="nn__facts rv" data-reveal>
          {h.facts.map(([k, v, note]) => (
            <div key={k}><dt>{k}</dt><dd>{v}</dd><dd className="nn__note">{note}</dd></div>
          ))}
        </dl>

        <h3 className="nn__h rv" data-reveal>Three rounds, from data to product.</h3>
        <ol className="nn__rounds">
          {h.rounds.map((r, i) => (
            <li key={r.title} className="rv" data-reveal style={{ '--d': `${i * 90}ms` }}>
              <span className="nn__n" aria-hidden="true">{i + 1}</span>
              <h4>{r.title}</h4>
              <p>{r.text}</p>
            </li>
          ))}
        </ol>

        <div className="nn__split">
          <div className="rv" data-reveal>
            <h3 className="nn__h">Pick a theme.</h3>
            <ul className="nn__themes">
              {h.themes.map((t) => (
                <li key={t.name}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON[t.icon]} /></svg>{t.name}</li>
              ))}
            </ul>
          </div>
          <div className="nn__fees rv" data-reveal>
            <h3 className="nn__h">Fee per team.</h3>
            <dl>
              {h.fees.map(([n, fee]) => <div key={n}><dt>Team of {n}</dt><dd>{fee}</dd></div>)}
            </dl>
            <Join />
            <p>Registration and payment happen on the {h.name} website, not here.</p>
          </div>
        </div>

        <h3 className="nn__h rv" data-reveal>Between the code.</h3>
        <ul className="nn__perks rv" data-reveal>{h.perks.map((p) => <li key={p}>{p}</li>)}</ul>

        <div className="nn__people rv" data-reveal>
          <div>
            <h3>Questions? Call a student coordinator</h3>
            <ul className="nn__calls">{h.contacts.map((p) => <li key={p.phone}><a href={`tel:${p.phone}`}><span>{p.name}</span>{p.phone}</a></li>)}</ul>
          </div>
          <div>
            <h3>Faculty coordinators</h3>
            <ul>{h.faculty.map((n) => <li key={n}>{n}</li>)}</ul>
          </div>
        </div>
      </div>
    </section>
  )
}
