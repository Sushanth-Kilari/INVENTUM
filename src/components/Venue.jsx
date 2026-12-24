import { venue, fest } from '../config/festData'
import ChapterHead from './ChapterHead'
import Magnetic from './Magnetic'
import Tba from './Tba'

// drawn from real positions (longitude to x, latitude to y): the coast from Gajuwaka up past Bheemunipatnam
const COAST = 'M70 420Q120 372 210 350Q236 338 245 315Q286 270 336 233Q362 206 378 175Q398 132 427 105Q462 82 490 47Q520 22 546 0H560'
const WAVES = [1, 2, 3, 4, 5, 6, 7]
const HILLS = [[170, 200, 74], [90, 110, 66], [214, 92, 50], [54, 236, 44]]

export default function Venue() {
  return (
    <section id="venue" className="venue chapter" aria-labelledby="ven-t">
      <div className="wrap">
        <ChapterHead art="venue" index="08" kicker="Venue — Right here on campus" title={<span id="ven-t">{venue.name} campus, Visakhapatnam.</span>} />

        <div className="venue__grid">
          <div className="venue__route rv" data-reveal aria-hidden="true">
            <svg viewBox="0 0 560 420">
              <defs>
                <linearGradient id="sea" x1="0" y1="0" x2="1" y2="1"><stop offset="0" className="map__s1" /><stop offset="1" className="map__s2" /></linearGradient>
                <radialGradient id="here"><stop offset="0" className="map__s3" /><stop offset="1" className="map__s3" stopOpacity="0" /></radialGradient>
              </defs>
              <path d={`${COAST} V420 Z`} fill="url(#sea)" />
              {WAVES.map((i) => <path key={i} className="map__wave" d={COAST} transform={`translate(${i * 17} ${i * 11})`} style={{ '--i': i }} />)}
              {HILLS.map(([x, y, r]) => [1, 0.68, 0.38].map((k) => <ellipse key={`${x}${k}`} className="map__hill" cx={x} cy={y} rx={r * k} ry={r * k * 0.62} />))}
              <path className="map__coast" d={COAST} />
              <path className="map__road" d="M0 316L84 338L112 284L200 296L238 282Q262 240 280 187Q286 130 308 93Q340 74 385 70L406 56L470 0" />
              <path className="map__route" d="M200 296L238 282Q262 240 280 187Q286 130 308 93Q340 74 385 70" pathLength="1" />
              <circle cx="385" cy="70" r="66" fill="url(#here)" />
              <circle cx="385" cy="70" r="16" className="venue__halo" />
              <path className="map__pin" d="M385 70C374 54 370 49 370 41A15 15 0 0 1 400 41C400 49 396 54 385 70ZM385 36a5 5 0 1 0 .1 0Z" />
              {[[200, 296, 'Visakhapatnam', 190, 320, 'end'], [336, 233, 'Rushikonda', 350, 238], [427, 105, 'Bheemunipatnam', 440, 112]].map(([x, y, t, tx, ty, a]) => (
                <g key={t}><circle className="map__dot" cx={x} cy={y} r="4" /><text className="map__t" x={tx} y={ty} textAnchor={a}>{t}</text></g>
              ))}
              <text className="map__here" x="358" y="40" textAnchor="end">{venue.name}</text>
              <text className="map__sea" x="400" y="330">Bay of Bengal</text>
              <text className="map__t" x="252" y="150" textAnchor="end">NH 16</text>
              <text className="map__fine" x="16" y="26">Sketch map, not to scale</text>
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
                  {venue.contacts.length ? (
                    <ul>{venue.contacts.map((p) => <li key={p.phone}>{p.name} · <a href={`tel:${p.phone}`}>{p.phone}</a></li>)}</ul>
                  ) : <Tba v={null} label="Contact details to be announced" />}
                  {fest.contact.email && <a href={`mailto:${fest.contact.email}`}>{fest.contact.email}</a>}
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
