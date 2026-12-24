import { useEffect, useRef, useState } from 'react'
import { schedule, preludes, events } from '../config/festData'
import { ticker } from '../lib/store'
import ChapterHead from './ChapterHead'
import Tba from './Tba'
import TimelineTree from './TimelineTree'
import { fest } from '../config/festData'
import { addToCalendar } from '../lib/calendar'

/** The red signal becomes the timeline: it fills down the rail as you scroll and lights each slot it passes. */
export default function Schedule() {
  const root = useRef(null)
  const fill = useRef(null)
  const dots = useRef([])
  const [branch, setBranch] = useState(null)

  const pickBranch = (i) => {
    const next = i === branch ? null : i
    setBranch(next)
    if (next !== null) root.current.children[next + 1 + preludes.length]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  useEffect(() => {
    const el = root.current
    return ticker.add(() => {
      const r = el.getBoundingClientRect()
      const vh = window.innerHeight
      if (r.bottom < -50 || r.top > vh + 50) return
      const tip = vh * 0.62 - r.top // y of signal tip relative to timeline top
      const p = Math.min(1, Math.max(0, tip / r.height))
      fill.current.style.transform = `scaleY(${p})`
      dots.current.forEach((d) => {
        if (!d) return
        const dr = d.getBoundingClientRect()
        d.classList.toggle('is-lit', dr.top + dr.height / 2 < vh * 0.62)
      })
    })
  }, [])

  let n = 0
  return (
    <section id="schedule" className="schedule chapter" aria-labelledby="sched-t">
      <div className="wrap">
        <ChapterHead art="schedule" index="03" kicker="Schedule — Plan your days" title={<span id="sched-t">What’s happening when.</span>}>
          The hackathon opens on 4 January and Paper Presentation on 6 January. The main days are 7 and 8 January. Timings land here the moment they’re confirmed, so keep checking back.
        </ChapterHead>

        <TimelineTree days={schedule} events={events} active={branch} onPick={pickBranch} />

        {fest.startsAt && (
          <button type="button" className="btn sched__cal" onClick={addToCalendar}>Add the dates to my calendar <span aria-hidden="true">＋</span></button>
        )}

        <div className="timeline" ref={root}>
          <div className="timeline__rail" aria-hidden="true">
            <div className="timeline__fill" ref={fill} />
          </div>

          {/* what happens earlier, then the two main days (index 0 and 1 on the tree) */}
          {[...preludes, ...schedule].map((d, k) => (
            <div className={`day${branch !== null && branch !== k - preludes.length ? ' is-faded' : ''}`} key={d.day}>
              <div className="day__head rv" data-reveal>
                <h3 className="day__n">{d.day}</h3>
                <p className="mono"><Tba v={d.date} label="Date TBA" /></p>
              </div>
              <ol className="day__slots">
                {d.slots.map((s) => {
                  const idx = n++
                  const ev = events.find((e) => e.id === s.eventId)
                  return (
                    <li className="slot rv" data-reveal key={idx}>
                      <span className="slot__dot" ref={(el) => (dots.current[idx] = el)} aria-hidden="true" />
                      <span className="slot__time mono"><Tba v={s.time} label="Time TBA" /></span>
                      <div className="slot__body">
                        <h4>{ev ? ev.name : s.title}</h4>
                        <p>{s.note}</p>
                      </div>
                    </li>
                  )
                })}
              </ol>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
