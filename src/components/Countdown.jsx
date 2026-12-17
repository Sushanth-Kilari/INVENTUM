import { useEffect, useState } from 'react'
import { fest } from '../config/festData'

const pad = (n) => String(n).padStart(2, '0')

function useTarget() {
  const t = fest.startsAt ? new Date(fest.startsAt).getTime() : null
  const target = t && !Number.isNaN(t) ? t : null
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!target) return
    let id = 0
    const run = () => {
      setNow(Date.now())
      id = setInterval(() => setNow(Date.now()), 1000)
    }
    const onVis = () => {
      clearInterval(id)
      if (!document.hidden) run()
    }
    if (!document.hidden) run()
    document.addEventListener('visibilitychange', onVis)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [target])
  return { target, left: target ? Math.max(0, target - now) : 0 }
}

const parts = (left) => [
  ['Days', Math.floor(left / 864e5)],
  ['Hours', Math.floor((left % 864e5) / 36e5)],
  ['Minutes', Math.floor((left % 36e5) / 6e4)],
  ['Seconds', Math.floor((left % 6e4) / 1e3)],
]

const TICKS = Array.from({ length: 60 }, (_, i) => {
  const a = (i / 60) * Math.PI * 2
  const long = i % 5 === 0
  const r1 = 192
  const r2 = long ? 176 : 184
  return { x1: 200 + Math.sin(a) * r1, y1: 200 - Math.cos(a) * r1, x2: 200 + Math.sin(a) * r2, y2: 200 - Math.cos(a) * r2, long }
})

/** The doomsday dial: tick ring, a seconds sweep, and the INVENTUM symbol behind whatever sits in front. */
function Dial({ sec = 0 }) {
  return (
    <svg className="doom__dial" viewBox="0 0 400 400" aria-hidden="true">
      <circle className="doom__ring doom__ring--spin" cx="200" cy="200" r="160" />
      <circle className="doom__ring doom__ring--in" cx="200" cy="200" r="140" />
      <g className="doom__ticks">
        {TICKS.map((t, i) => (
          <line key={i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} className={t.long ? 'is-long' : ''} />
        ))}
      </g>
      <circle className="doom__sweep" cx="200" cy="200" r="168" pathLength="60" strokeDasharray={`${sec} 60`} transform="rotate(-90 200 200)" />
      <g className="doom__mark" transform="translate(66 70) scale(4.2)">
        <path d="M12 48 L32 14 L52 48" fill="none" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M22 36 H42" strokeWidth="3" strokeLinecap="round" opacity=".55" fill="none" />
        <circle cx="32" cy="14" r="6.5" className="doom__node" />
      </g>
    </svg>
  )
}

/**
 * Counts down to fest.startsAt. Until that date is set it shows a plain "dates to be announced" note,
 * so nothing is ever invented. `band` is the large doomsday-clock version used in the Questions section.
 */
export default function Countdown({ band = false }) {
  const { target, left } = useTarget()

  if (band) {
    const live = target && left === 0
    const running = target && left > 0
    const p = parts(left)
    return (
      <div className={`doom rv${running ? '' : ' doom--still'}`} data-reveal {...(running ? { role: 'timer', 'aria-label': 'Time until INVENTUM begins' } : {})}>
        <Dial sec={running ? p[3][1] : 60} />
        <div className="doom__front">
          <p className="doom__k mono">
            <span>Countdown{running ? <span className="doom__long"> to INVENTUM</span> : ''}</span>
            {running && fest.dateLabel && <span className="doom__date">{fest.dateLabel}</span>}
          </p>
          {running ? (
            <ul className="doom__row">
              {p.map(([label, v]) => (
                <li key={label}>
                  <b>{pad(v)}</b>
                  <span className="mono">{label}</span>
                </li>
              ))}
            </ul>
          ) : (
            <>
              <p className="doom__big">{live ? 'INVENTUM is live.' : 'Dates to be announced.'}</p>
              <p className="doom__note">{live ? fest.dateLabel : 'The clock starts the moment the dates are official.'}</p>
            </>
          )}
        </div>
      </div>
    )
  }

  if (!target) {
    return (
      <p className="chip mono">
        <i className="chip__dot" /> Festival dates to be announced
      </p>
    )
  }
  if (left === 0) {
    return (
      <p className="chip chip--live mono">
        <i className="chip__dot" /> INVENTUM is live
      </p>
    )
  }
  const p = parts(left)
  return (
    <p className="countdown mono" role="timer" aria-label="Time until INVENTUM begins">
      <svg className="countdown__dial" viewBox="0 0 40 40" aria-hidden="true">
        <circle className="countdown__track" cx="20" cy="20" r="17" />
        <circle className="countdown__sweep" cx="20" cy="20" r="17" pathLength="60" strokeDasharray={`${p[3][1]} 60`} transform="rotate(-90 20 20)" />
        <path className="countdown__mark" d="M12 30 L20 14 L28 30 M16 25.5 H24" />
        <circle className="countdown__node" cx="20" cy="14" r="2.6" />
      </svg>
      <span className="countdown__k">Doomsday in</span>
      {p.map(([label, v]) => (
        <span key={label} className="countdown__u">
          <b>{pad(v)}</b>
          {label[0].toLowerCase()}
        </span>
      ))}
    </p>
  )
}
