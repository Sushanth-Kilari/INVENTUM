import { useCallback, useState } from 'react'
import { team } from '../config/festData'
import ChapterHead from './ChapterHead'
import Dialog from './Dialog'
import SignalArt from './SignalArt'
import Tba from './Tba'

/** What each people-section says about itself. The faculty section is #team, the students' is #students. */
const COPY = {
  faculty: {
    id: 'team',
    art: 'faculty',
    index: '04',
    kicker: 'Faculty — Our guides',
    title: 'Our guides.',
    intro: 'The faculty who guide INVENTUM. Tap a portrait for their contact details.',
  },
  students: {
    id: 'students',
    art: 'students',
    index: '05',
    kicker: 'Students — Your seniors, your hosts',
    title: 'Meet the crew.',
    intro: 'The students who run INVENTUM: convenors, co-convenors and coordinators. Tap a portrait to know more.',
  },
}

const Portrait = ({ p, i }) =>
  p.photo ? <img src={p.photo} alt="" width="400" height="480" loading="lazy" /> : <SignalArt seed={40 + i} w={360} h={440} count={34} />

function PersonDialog({ p, i, onClose }) {
  return (
    <Dialog labelledBy="person-t" onClose={onClose} className="modal__panel--person">
      <div className="person__pic"><Portrait p={p} i={i} /></div>
      <div className="person__txt">
        <p className="mono person__role">{p.role}</p>
        <h3 id="person-t" className="modal__t"><Tba v={p.name} label="Name to be announced" /></h3>
        {p.title && <p className="person__title">{p.title}{p.qualification ? `, ${p.qualification}` : ''}</p>}
        {p.bio && <p className="modal__d">{p.bio}</p>}
        {(p.phone || p.email) && (
          <div className="person__ways">
            {p.phone && <a href={`tel:${p.phone}`}><span className="mono">Call</span>{p.phone}</a>}
            {p.email && <a href={`mailto:${p.email}`}><span className="mono">Email</span><span>{p.email.split('@')[0]}<wbr />@{p.email.split('@')[1]}</span></a>}
          </div>
        )}
      </div>
    </Dialog>
  )
}

export default function Team({ group: gid = 'faculty' }) {
  const [sel, setSel] = useState(null)
  const close = useCallback(() => setSel(null), [])
  const people = team.find((g) => g.id === gid).sections.flatMap((s) => s.members)
  const c = COPY[gid]

  return (
    <section id={c.id} className="team chapter" aria-labelledby={`${c.id}-t`}>
      <div className="wrap">
        <ChapterHead art={c.art} index={c.index} kicker={c.kicker} title={<span id={`${c.id}-t`}>{c.title}</span>}>
          {c.intro}
        </ChapterHead>

        <ul className={`faces faces--${gid}`}>
          {people.map((p, i) => (
            // the principal and the head of department come first, on wider cards
            <li key={p.name || i} className={`rv${gid === 'faculty' && i < 2 ? ' is-lead' : ''}`} data-reveal style={{ '--d': `${(i % 4) * 80}ms` }}>
              <button type="button" className="face" onClick={() => setSel(i)} data-cursor="View">
                <span className="face__pic"><Portrait p={p} i={i} /></span>
                <span className="face__txt">
                  <span className="face__role">{p.role}</span>
                  <span className="face__name"><Tba v={p.name} label="Name to be announced" /></span>
                  {p.title && <span className="face__sub">{p.title}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {sel !== null && <PersonDialog p={people[sel]} i={sel} onClose={close} />}
    </section>
  )
}
