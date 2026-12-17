import { venue, fest } from '../config/festData'
import ChapterHead from './ChapterHead'
import Magnetic from './Magnetic'
import Tba from './Tba'

export default function Venue() {
  const c = venue.contactPerson
  return (
    <section id="venue" className="venue chapter" aria-labelledby="ven-t">
      <div className="wrap">
        <ChapterHead av="venue" index="08" sticker="drop by!" stickerTone="pink" tilt="3deg" kicker="Venue — Right here on campus" title={<span id="ven-t">{venue.name} campus, Visakhapatnam.</span>} />

        <div className="venue__grid">
          <div className="venue__route rv" data-reveal aria-hidden="true">
            <svg viewBox="0 0 520 360">
              <path className="venue__path" d="M20 320 C 120 300, 120 200, 220 210 S 360 260, 380 150 S 440 70, 480 60" pathLength="1" />
              <circle cx="20" cy="320" r="6" className="venue__from" />
              <g transform="translate(480,60)">
                <circle r="22" className="venue__halo" />
                <circle r="9" className="venue__pin" />
              </g>
              <text x="34" y="340" className="venue__lbl">You</text>
              <text x="452" y="36" className="venue__lbl" textAnchor="end">{venue.name}</text>
            </svg>
          </div>

          <div className="venue__info">
            <dl>
              <div className="rv" data-reveal>
                <dt className="mono">Campus</dt>
                <dd>{venue.full}</dd>
              </div>
              <div className="rv" data-reveal>
                <dt className="mono">Address</dt>
                <dd>{venue.address}</dd>
              </div>
              <div className="rv" data-reveal>
                <dt className="mono">On campus</dt>
                <dd>{venue.spots.length ? (
                  <ul>{venue.spots.map((d, i) => <li key={i}><b>{d.name}</b>{d.note ? ` — ${d.note}` : ''}</li>)}</ul>
                ) : <Tba v={null} label="Venue for each event will be listed on the event" />}</dd>
              </div>
              <div className="rv" data-reveal>
                <dt className="mono">Contact</dt>
                <dd>
                  <Tba v={c.name || fest.contact.phone || fest.contact.email} label="Contact details to be announced" />
                  {c.phone && <> · <a href={`tel:${c.phone}`}>{c.phone}</a></>}
                  {(c.email || fest.contact.email) && <> · <a href={`mailto:${c.email || fest.contact.email}`}>{c.email || fest.contact.email}</a></>}
                </dd>
              </div>
            </dl>
            <Magnetic as="a" className="btn btn--solid" href={venue.mapUrl} target="_blank" rel="noopener noreferrer" data-cursor="Map">
              Campus on the map <span aria-hidden="true">↗</span>
            </Magnetic>
          </div>
        </div>
      </div>
    </section>
  )
}
