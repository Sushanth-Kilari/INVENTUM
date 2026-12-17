import { useState } from 'react'
import { experiences } from '../config/festData'
import ChapterHead from './ChapterHead'
import Tba from './Tba'
import SignalArt from './SignalArt'

/** Image accordion: one panel opens at a time (hover, focus or tap); the rest fold into slim strips. */
export default function Experiences() {
  const [open, setOpen] = useState(0)
  return (
    <section id="experiences" className="exp chapter" aria-labelledby="exp-t">
      <div className="wrap">
        <ChapterHead av="experiences" index="04" sticker="forge!" tilt="3deg" kicker="Workshops — Get your hands dirty" title={<span id="exp-t">Learn by doing, not just watching.</span>}>
          Hands-on sessions, talks and live demos. Speakers and topics show up here as soon as they’re confirmed.
        </ChapterHead>

        <div className="acd" role="list">
          {experiences.map((x, i) => (
            <article
              key={x.id}
              role="listitem"
              className={`acd__p${open === i ? ' is-open' : ''}`}
              tabIndex={0}
              data-liquid
              onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen(i)}
              onFocus={() => setOpen(i)}
              onClick={() => setOpen(i)}
              aria-label={`${x.kind}: ${x.title}`}
            >
              <div className="acd__art liquid-t" aria-hidden="true">
                <SignalArt seed={i + 11} w={600} h={520} count={34} />
              </div>
              <span className="acd__n mono">0{i + 1}</span>
              <p className="acd__v mono" aria-hidden="true">{x.kind}</p>
              <div className="acd__body">
                <p className="mono acd__k">{x.kind}</p>
                <h3>{x.title}</h3>
                <p className="acd__b"><Tba v={x.blurb} label="Topic to be announced" /></p>
                <p className="acd__s mono">Speaker · <Tba v={x.speaker} label="TBA" /></p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
