import { useMemo, useState } from 'react'
import { team } from '../config/festData'
import ChapterHead from './ChapterHead'
import SignalArt from './SignalArt'
import Tba from './Tba'

/** What each people-section says about itself. The faculty section is #team, the students' is #students. */
const COPY = {
  faculty: {
    id: 'team',
    av: 'team',
    index: '04',
    kicker: 'Faculty — Our guides',
    title: 'Our guides.',
    intro: 'The faculty who guide us (and keep us out of trouble). Tap a name for their contact details.',
  },
  students: {
    id: 'students',
    av: 'students',
    index: '05',
    kicker: 'Students — Your seniors, your hosts',
    title: 'Meet the crew.',
    intro: 'The students who run INVENTUM: convenor, co-convenor and coordinators. Say hi when you see them, they’ve earned it.',
  },
}

export default function Team({ group: gid = 'faculty' }) {
  const [sel, setSel] = useState(0)
  const group = team.find((g) => g.id === gid)
  const c = COPY[gid]

  // flatten members but remember their section heading
  const flat = useMemo(() => {
    const out = []
    group.sections.forEach((sec) => sec.members.forEach((m) => out.push({ ...m, section: sec.label })))
    return out
  }, [group])
  const person = flat[Math.min(sel, flat.length - 1)]

  const renderCard = (cls) => (
    <figure className={`team__card team__card--compact ${cls}`} key={gid + sel + cls}>
      <div className="team__portrait" data-tilt>
        {person.photo ? (
          <img src={person.photo} alt={person.name || person.role} width="360" height="432" />
        ) : (
          <SignalArt seed={(gid === 'faculty' ? 40 : 90) + sel} w={360} h={440} count={34} />
        )}
        <span className="team__tag mono">{person.section}</span>
      </div>
      <figcaption>
        <p className="mono">{person.role}{person.year ? ` · ${person.year}` : ''}</p>
        <h3><Tba v={person.name} label="Name to be announced" /></h3>
        {person.title ? <p className="team__title">{person.title}</p> : <p><Tba v={person.bio} label="Short bio will appear here." /></p>}
        {person.phone && <p><a href={`tel:${person.phone}`}>{person.phone}</a></p>}
        {person.email && <p><a href={`mailto:${person.email}`}>{person.email.split('@')[0]}<wbr />@{person.email.split('@')[1]}</a></p>}
        {person.qualification && <p className="team__qual"><span className="mono">Qualification</span>{person.qualification}</p>}
      </figcaption>
    </figure>
  )

  let idx = -1
  return (
    <section id={c.id} className={`team chapter`} aria-labelledby={`${c.id}-t`}>
      <div className="wrap">
        <ChapterHead av={c.av} index={c.index} sticker={c.id === 'students' ? 'the crew!' : 'say hi!'} stickerTone={c.id === 'students' ? 'sky' : ''} tilt={c.id === 'students' ? '3deg' : '-3deg'} kicker={c.kicker} title={<span id={`${c.id}-t`}>{c.title}</span>}>
          {c.intro}
        </ChapterHead>

        <div className="team__grid">
          <div className="team__lists">
            {group.sections.map((sec) => (
              <div key={sec.label} className="team__sec">
                <h3 className="mono team__sech">{sec.label} <span>{sec.members.length}</span></h3>
                <ul className="team__list">
                  {sec.members.map((p) => {
                    idx += 1
                    const mine = idx
                    return (
                      <li key={mine}>
                        <button type="button" className={`acc${mine === sel ? ' is-open' : ''}`} aria-expanded={mine === sel} onClick={() => setSel(mine)} data-cursor="View">
                          <span className="mono">{String(mine + 1).padStart(2, '0')}</span>
                          <span className="acc__name"><Tba v={p.name} label="Name to be announced" /></span>
                          <span className="acc__role mono">{p.role}{p.year ? ` · ${p.year}` : ''}</span>
                        </button>
                        {mine === sel && renderCard('team__card--inline')}
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>

          {renderCard('team__card--side')}
        </div>
      </div>
    </section>
  )
}
