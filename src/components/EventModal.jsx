import { categories, CAT_COLOR } from '../config/festData'
import { tint } from '../lib/theme'
import Dialog from './Dialog'
import EventArt from './EventArt'
import Tba from './Tba'
import Crew from './Crew'

export default function EventModal({ event, onClose }) {
  const cat = categories.find((c) => c.id === event.category)

  const rows = [
    ['Participation', event.participation],
    ['Team size', event.teamSize],
    ['Date', event.date],
    ['Time', event.time],
    ['Venue', event.venue],
  ]
  // only some events have these, so they are never listed as missing
  const extras = [['Registration fee', event.fee], ['Prizes', event.rewards], ['Certificates', event.certificates]].filter(([, v]) => v)

  const waiting = rows.filter(([k, v]) => !v && !(k === 'Team size' && event.participation === 'Individual')).map(([k]) => k)

  return (
    <Dialog labelledBy="ev-title" onClose={onClose} className="modal__panel--event">
        <div className="modal__art" style={{ '--c': tint(CAT_COLOR[event.category] || '#4BEFA0') }}><EventArt id={event.id} className="is-live" /></div>
        <p className="mono modal__k">
          <span className="chip__dot" /> {cat?.label}
          {event.placeholder && <em className="badge">Placeholder</em>}
        </p>
        <h3 id="ev-title" className="modal__t">{event.name}</h3>
        <p className="modal__d">
          {event.description || 'Description and rules will be announced soon.'}
        </p>

        <dl className="modal__grid">
          {[...rows.filter(([, v]) => v), ...extras].map(([k, v]) => (
            <div key={k}>
              <dt className="mono">{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>

        {waiting.length > 0 && <p className="modal__wait">Still to be announced: {waiting.join(', ').toLowerCase()}.</p>}

        <Crew event={event} />

        <div className="modal__rules">
          <h4 className="mono">{event.rules?.length ? 'Rounds and rules' : 'Rules'}</h4>
          {event.rules?.length ? (
            <ol>{event.rules.map((r, i) => <li key={i}>{r}</li>)}</ol>
          ) : (
            <p><Tba v={null} /></p>
          )}
        </div>

        {(event.registerUrl || event.more) && (
          <div className="modal__go">
            {event.registerUrl && (
              <a className="btn btn--solid" href={event.registerUrl} target="_blank" rel="noopener noreferrer">
                Register now <span aria-hidden="true">↗</span>
              </a>
            )}
            {event.more && <a className="btn" href={event.more} onClick={onClose}>Rounds, themes and fees</a>}
          </div>
        )}
    </Dialog>
  )
}
