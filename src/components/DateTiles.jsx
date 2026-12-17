import { fest } from '../config/festData'

const WEEK = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']

/**
 * The fest dates, each hanging on its own thread of web. Tap a date to follow that day's branch.
 */
export default function DateTiles({ days, active, onPick }) {
  const first = new Date(fest.startsAt)
  const left = Math.max(0, Math.ceil((first.getTime() - Date.now()) / 864e5))

  return (
    <div className="dates" role="group" aria-label="Fest dates">
      {days.slice(0, 3).map((d, i) => {
        const [num, month = ''] = (d.date ?? '').split(' ')
        const week = new Date(first.getTime() + i * 864e5).getDay()
        return (
          <div className="dates__hang" key={d.day} style={{ '--i': i }}>
            <button
              type="button"
              className="dates__tile mono"
              aria-pressed={active === i}
              aria-label={`${d.day}, ${d.date}`}
              onClick={() => onPick(i)}
              data-cursor="Go"
            >
              <span className="dates__w">{WEEK[week]}</span>
              <b>{num || '?'}</b>
              <span className="dates__m">{month.slice(0, 3)}</span>
            </button>
          </div>
        )
      })}
      <p className="dates__left mono">{left > 0 ? `${left} days to go` : 'It is happening'}</p>
    </div>
  )
}
