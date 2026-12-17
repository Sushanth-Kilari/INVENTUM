import { useState } from 'react'
import { categories } from '../config/festData'
import { ditherBurst } from '../lib/dither'
import { playTick } from '../lib/sound'

/**
 * "Which event is your vibe?" A 3-question quiz that points a visitor at an event category.
 * Each answer adds a point to one or two categories; the top score wins. Nothing is stored or sent.
 */
const QS = [
  {
    q: 'It’s 2 AM and you’re still awake. Why?',
    a: [
      { t: 'Debugging one stubborn bug', s: ['code'] },
      { t: '“Just one more” tech quiz question', s: ['tech'] },
      { t: 'Reading a paper I swore I’d skim', s: ['paper'] },
      { t: 'Chatting, laughing, planning the next plan', s: ['fun'] },
    ],
  },
  {
    q: 'Your group project, your role?',
    a: [
      { t: 'The one who actually builds it', s: ['code'] },
      { t: 'The one who answers before the question ends', s: ['tech'] },
      { t: 'The one who explains it on stage', s: ['paper'] },
      { t: 'The one who keeps everyone smiling', s: ['fun'] },
    ],
  },
  {
    q: 'Pick a fest-day plan:',
    a: [
      { t: 'Race the clock on a tough problem', s: ['code', 'tech'] },
      { t: 'Put my idea on a poster and talk it through', s: ['paper'] },
      { t: 'Roll the dice on a tech game', s: ['tech'] },
      { t: 'Win something fun and make new friends', s: ['fun'] },
    ],
  },
]

export default function Vibe() {
  const [step, setStep] = useState(0)
  const [score, setScore] = useState({})

  const answer = (a, e) => {
    const next = { ...score }
    a.s.forEach((id, i) => { next[id] = (next[id] || 0) + (i === 0 ? 2 : 1) })
    setScore(next)
    setStep(step + 1)
    playTick(step)
    if (step + 1 === QS.length && e?.clientX != null) ditherBurst(e.clientX, e.clientY, 220)
  }

  const done = step >= QS.length
  const topId = done ? Object.entries(score).sort((x, y) => y[1] - x[1])[0]?.[0] : null
  const top = categories.find((c) => c.id === topId) || categories[0]

  const seeEvents = () => {
    window.dispatchEvent(new CustomEvent('inventum:category', { detail: top.id }))
    document.getElementById('events')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  const again = () => { setStep(0); setScore({}) }

  return (
    <section id="vibe" className="vibe" aria-labelledby="vibe-t">
      <div className="wrap">
        <div className="vibe__card">
          <p className="vibe__k mono">Quick quiz · 3 questions · trust your instincts</p>
          <h2 className="vibe__t" id="vibe-t">Which event is your vibe?</h2>

          {!done ? (
            <div className="vibe__q" key={step}>
              <p className="vibe__n mono">Question {step + 1} of {QS.length}</p>
              <p className="vibe__ask">{QS[step].q}</p>
              <div className="vibe__opts">
                {QS[step].a.map((a) => (
                  <button type="button" key={a.t} className="vibe__opt" onClick={(e) => answer(a, e)}>{a.t}</button>
                ))}
              </div>
              <div className="vibe__bar" aria-hidden="true"><i style={{ width: `${(step / QS.length) * 100}%` }} /></div>
            </div>
          ) : (
            <div className="vibe__res" aria-live="polite">
              <p className="vibe__n mono">Your vibe</p>
              <p className="vibe__big">{top.label}</p>
              <p className="vibe__ask">{top.blurb} Mee type event idhe!</p>
              <div className="vibe__btns">
                <button type="button" className="btn btn--solid" onClick={seeEvents}>Show me {top.short} events <span aria-hidden="true">→</span></button>
                <button type="button" className="btn" onClick={again}>Try again</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
