import Tba from './Tba'

const Y = [110, 290]
const branchPath = (y) => (y === 200 ? 'M250,200L985,200' : `M250,200C330,200 320,${y} 420,${y}L985,${y}`)
// short side shoots, purely decorative: the "what if" lines that never became a day
const TWIGS = ['M520,110C560,108 560,68 610,62', 'M760,110C800,112 805,150 850,156', 'M500,290C540,292 545,334 590,340', 'M780,290C815,288 820,250 865,244']

/** The fest as a branching timeline: one line from today that splits into the two days. Tap a branch to follow it. */
export default function TimelineTree({ days, events, active, onPick }) {
  const key = (i) => (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onPick(i)
    }
  }
  const sel = active === null ? null : days[active]
  // phones get a tighter crop, so the labels are large enough to read
  const narrow = window.matchMedia('(max-width: 760px)').matches

  return (
    <div className="tree rv" data-reveal>
      <p className="tree__k mono">
        <span>Timeline monitor</span>
        <span>{sel ? `Following branch ${String(active + 1).padStart(2, '0')}` : '2 branches detected · tap one'}</span>
      </p>
      <svg viewBox={narrow ? '200 30 800 340' : '0 0 1000 400'} role="group" aria-label="The two days of the fest as branches of a timeline">
        <path d="M14,200C60,188 90,214 135,200S210,188 250,200" className="tree__trunk" />
        <circle cx="250" cy="200" r="11" className="tree__split" />
        <text x="14" y="232" className="tree__now">NOW</text>
        {TWIGS.map((d, i) => <path key={i} d={d} className="tree__twig" />)}
        {days.slice(0, 2).map((day, i) => {
          const y = Y[i]
          const d = branchPath(y)
          const on = active === i
          return (
            <g
              key={day.day}
              className={`tree__b${on ? ' is-on' : ''}${active !== null && !on ? ' is-dim' : ''}`}
              role="button"
              tabIndex={0}
              aria-pressed={on}
              aria-label={`${day.day}, ${day.date ?? 'date to be announced'}: ${day.slots.length} slots`}
              onClick={() => onPick(i)}
              onKeyDown={key(i)}
            >
              <path d={d} className="tree__hit" />
              <path d={d} className="tree__line" />
              <path d={d} className="tree__flow" />
              <text x="425" y={y - 22} className="tree__day">{day.day.toUpperCase()} · {(day.date ?? 'TBA').toUpperCase()}</text>
              {(day.marks ? day.marks.map((title) => ({ title })) : day.slots).map((s, j, all) => {
                const x = 470 + (j * 470) / Math.max(1, all.length - 1 + 0.15)
                const ev = events.find((e) => e.id === s.eventId)
                return (
                  <g key={j} transform={`translate(${x},${y})`}>
                    <circle r="8" className="tree__node" />
                    <text y="27" textAnchor="middle" className="tree__slot">{ev ? ev.name : s.title}</text>
                  </g>
                )
              })}
            </g>
          )
        })}
      </svg>
      <p className="tree__read mono" aria-live="polite">
        {sel ? (
          <>
            {sel.day} · <Tba v={sel.date} label="Date TBA" /> · {sel.slots.length} slots · timings to be announced
          </>
        ) : (
          '7 & 8 January 2027 · pick a branch to highlight its day below'
        )}
      </p>
    </div>
  )
}
