import Tba from './Tba'

const initials = (n) => n.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase()

/** Student + faculty coordinators for one event, with photos when supplied. Split into girls and boys only if the data says so. */
export default function Crew({ event, compact = false }) {
  const list = event.studentCoordinators || []
  const split = list.some((c) => c.gender)
  const groups = split ? [['girl', 'Girls'], ['boy', 'Boys']] : [[undefined, null]]
  return (
    <div className={`crew${compact ? ' crew--compact' : ''}`}>
      <p className="mono crew__k">Student coordinators</p>
      {!list.length ? (
        // until there are names, one line says it
        <p className="crew__fac"><Tba v={null} label="TBA" /></p>
      ) : compact && !split ? (
        <p className="crew__fac">{list.map((c) => c.name).join(', ')}</p>
      ) : (
      <div className={`crew__groups${split ? '' : ' crew__groups--one'}`}>
        {groups.map(([g, label]) => {
          const mine = list.filter((c) => c.gender === g)
          const shown = mine.length ? mine : [null, null] // two slots each until names arrive
          return (
            <div key={g || 'all'} className="crew__group">
              {label && <span className="mono crew__g">{label}</span>}
              <ul>
                {shown.map((c, i) => (
                  <li key={i} className="crew__p">
                    <span className="crew__av">
                      {c?.photo ? <img src={c.photo} alt={c.name || ''} loading="lazy" /> : c?.name ? initials(c.name) : '?'}
                    </span>
                    <span className="crew__n">
                      {c ? <>{c.name}{c.phone && !compact && <a href={`tel:${c.phone}`}>{c.phone}</a>}</> : <Tba v={null} label="TBA" />}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>
      )}
      <p className="mono crew__k crew__k--f">Faculty coordinators</p>
      {event.facultyCoordinators?.length ? (
        <ul className="crew__facs">{event.facultyCoordinators.map((n) => <li key={n}>{n}</li>)}</ul>
      ) : (
        <p className="crew__fac"><Tba v={null} label="TBA" /></p>
      )}
    </div>
  )
}
