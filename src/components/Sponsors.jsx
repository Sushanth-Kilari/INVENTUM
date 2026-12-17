import { useState } from 'react'
import { sponsors, sponsorship, fest, categories, schedule } from '../config/festData'
import ChapterHead from './ChapterHead'
import Magnetic from './Magnetic'
import Tba from './Tba'

/** Nothing is sent or stored: it just shows a company how its name would sit beside INVENTUM. */
const SIZES = [
  { id: 'title', label: 'Title partner', scale: 1 },
  { id: 'associate', label: 'Associate partner', scale: 0.7 },
  { id: 'supporter', label: 'Supporter', scale: 0.5 },
]

function BrandPreview() {
  const [name, setName] = useState('')
  const [size, setSize] = useState('title')
  const tier = SIZES.find((t) => t.id === size)
  const shown = name.trim() || 'Your brand'
  return (
    <div className="bp rv" data-reveal>
      <div className="bp__ctrl">
        <p className="mono bp__k">See your name on the network</p>
        <label className="bp__label" htmlFor="bp-name">Type your organisation</label>
        <input
          id="bp-name"
          className="bp__input"
          type="text"
          value={name}
          maxLength={24}
          placeholder="Your brand"
          autoComplete="off"
          onChange={(e) => setName(e.target.value)}
        />
        <div className="bp__tiers" role="group" aria-label="Partner level">
          {SIZES.map((t) => (
            <button key={t.id} type="button" className="tag mono" aria-pressed={size === t.id} onClick={() => setSize(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
        <p className="bp__note">A preview only. Nothing you type is saved or sent.</p>
      </div>
      <div className="bp__stage" aria-live="polite">
        <span className="mono bp__tag">{tier.label}</span>
        <p className="bp__line" style={{ '--s': tier.scale }}>
          <span className="bp__fest">INVENTUM</span>
          <span className="bp__x" aria-hidden="true">×</span>
          <span className="bp__brand">{shown}</span>
        </p>
        <span className="mono bp__where">{fest.department} · {fest.institution}</span>
      </div>
    </div>
  )
}

export default function Sponsors() {
  const mail = fest.contact.email
  const deck = sponsorship.deckUrl
  const days = schedule.length
  return (
    <section id="sponsors" className="sponsors chapter" aria-labelledby="spo-t">
      <div className="wrap">
        <ChapterHead av="sponsors" index="08" sticker="team up!" stickerTone="mint" tilt="-3deg" kicker="Partners — Team up with us" title={<span id="spo-t">Back the builders.</span>}>
          INVENTUM brings the students of {fest.department} at {fest.institution} together to build, compete and learn. Partner with us and be part of it.
        </ChapterHead>

        <ul className="facts rv" data-reveal aria-label="INVENTUM at a glance">
          <li><b>{days}</b><span className="mono">Days</span></li>
          <li><b>{categories.length}</b><span className="mono">Event categories</span></li>
          <li><b><Tba v={sponsorship.eventCount} /></b><span className="mono">Events</span></li>
          <li><b><Tba v={sponsorship.expectedParticipants} /></b><span className="mono">Expected participants</span></li>
          <li><b>ANITS</b><span className="mono">{fest.department} students</span></li>
        </ul>

        <h3 className="mono why__k rv" data-reveal>Ways to partner</h3>
        <ul className="why">
          {sponsorship.ways.map((w) => (
            <li key={w.k} className="why__card rv" data-reveal>
              <span className="mono">{w.k}</span>
              <h4>{w.title}</h4>
              <p>{w.text}</p>
            </li>
          ))}
        </ul>

        <BrandPreview />

        <h3 className="mono why__k rv" data-reveal>Our partners</h3>
        {sponsors.map((t) => (
          <div className="tier rv" data-reveal key={t.tier}>
            <h3 className="mono tier__k">{t.tier}</h3>
            <ul className="tier__row">
              {t.slots.map((s, i) => (
                <li key={i} className="logo-slot">
                  {s.logo ? (
                    s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer"><img src={s.logo} alt={s.name || ''} loading="lazy" /></a> : <img src={s.logo} alt={s.name || ''} loading="lazy" />
                  ) : (
                    <span className="mono">Your logo here</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div className="sponsors__cta rv" data-reveal>
          <p>Want your organisation on the network?</p>
          <div className="sponsors__btns">
            {mail ? (
              <Magnetic as="a" className="btn btn--solid" href={`mailto:${mail}?subject=INVENTUM%20partnership`}>Become a partner <span aria-hidden="true">→</span></Magnetic>
            ) : (
              <span className="btn btn--off" aria-disabled="true">Partnership contact coming soon</span>
            )}
            {deck && (
              <a className="btn" href={deck} target="_blank" rel="noopener noreferrer">Download the brochure</a>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
