import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { categories } from '../config/festData'
import Tba from './Tba'
import Crew from './Crew'

/** Accessible dialog: focus trap, Esc, backdrop click, scroll lock, focus restore. */
export default function EventModal({ event, onClose }) {
  const ref = useRef(null)
  const closeBtn = useRef(null)
  const cat = categories.find((c) => c.id === event.category)

  useEffect(() => {
    const opener = document.activeElement
    document.documentElement.classList.add('modal-open')
    closeBtn.current?.focus()
    const key = (e) => {
      if (e.key === 'Escape') return onClose()
      if (e.key !== 'Tab') return
      const f = ref.current.querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"])')
      if (!f.length) return
      const first = f[0]
      const last = f[f.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', key)
    return () => {
      document.documentElement.classList.remove('modal-open')
      document.removeEventListener('keydown', key)
      opener?.focus?.()
    }
  }, [onClose])

  const rows = [
    ['Participation', event.participation],
    ['Team size', event.teamSize],
    ['Date', event.date],
    ['Time', event.time],
    ['Venue', event.venue],
  ]

  // on <body>: inside <main> the top bar and the network labels would sit on top of it
  return createPortal(
    <div className="modal" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal__panel" role="dialog" aria-modal="true" aria-labelledby="ev-title" ref={ref}>
        <button type="button" className="modal__close mono" ref={closeBtn} onClick={onClose}>
          Close <span aria-hidden="true">✕</span>
        </button>
        <p className="mono modal__k">
          <span className="chip__dot" /> {cat?.label}
          {event.placeholder && <em className="badge">Placeholder</em>}
        </p>
        <h3 id="ev-title" className="modal__t">{event.name}</h3>
        <p className="modal__d">
          {event.description || 'Description and rules will be announced soon.'}
        </p>

        <dl className="modal__grid">
          {rows.map(([k, v]) => (
            <div key={k}>
              <dt className="mono">{k}</dt>
              <dd><Tba v={v} /></dd>
            </div>
          ))}
        </dl>

        <Crew event={event} />

        <div className="modal__rules">
          <h4 className="mono">Rules</h4>
          {event.rules?.length ? (
            <ol>{event.rules.map((r, i) => <li key={i}>{r}</li>)}</ol>
          ) : (
            <p><Tba v={null} /></p>
          )}
        </div>

        {event.registerUrl && (
          <a className="btn btn--solid" href={event.registerUrl} target="_blank" rel="noopener noreferrer">
            Register now <span aria-hidden="true">↗</span>
          </a>
        )}
      </div>
    </div>,
    document.body,
  )
}
