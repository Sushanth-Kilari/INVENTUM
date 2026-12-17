import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { diveOrder } from '../lib/dive'
import { pass, usePass, findClashes } from '../lib/pass'
import { makePassCard } from '../lib/passCard'

/** Floating "My pass" button + dialog. Everything stays in this browser. */
export default function PassDrawer() {
  const { ids, name } = usePass()
  const [open, setOpen] = useState(false)
  const [img, setImg] = useState(null)
  const [busy, setBusy] = useState(false)
  const first = useRef(null)
  const chosen = diveOrder.filter((e) => ids.includes(e.id))
  const clashes = findClashes(chosen)

  useEffect(() => {
    if (!open) return
    const opener = document.activeElement
    document.documentElement.classList.add('modal-open')
    first.current?.focus()
    const key = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', key)
    return () => {
      document.documentElement.classList.remove('modal-open')
      document.removeEventListener('keydown', key)
      opener?.focus?.()
    }
  }, [open])

  useEffect(() => () => img && URL.revokeObjectURL(img.url), [img])

  const build = async () => {
    setBusy(true)
    const blob = await makePassCard({ name, events: chosen })
    setImg({ url: URL.createObjectURL(blob), blob })
    setBusy(false)
  }
  const share = async () => {
    const file = new File([img.blob], 'inventum-pass.png', { type: 'image/png' })
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'My INVENTUM pass' })
      } catch {}
    }
  }

  return (
    <>
      <button type="button" className="passbtn mono" aria-label="My pass" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <span className="passbtn__l">My </span>pass <b>{chosen.length}</b>
      </button>

      {/* on <body>: the top bar is hidden while a dialog is open, so the dialog must not live inside it */}
      {open && createPortal(
        <div className="modal" onPointerDown={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div className="modal__panel" role="dialog" aria-modal="true" aria-labelledby="pass-t">
            <button type="button" className="modal__close mono" ref={first} onClick={() => setOpen(false)}>Close <span aria-hidden="true">✕</span></button>
            <p className="mono modal__k">Saved only on this device</p>
            <h3 id="pass-t" className="modal__t">My pass</h3>

            <label className="mono pass__lbl" htmlFor="pass-name">Your name (for the card)</label>
            <input id="pass-name" className="pass__in" value={name} maxLength={24} onChange={(e) => { pass.setName(e.target.value); setImg(null) }} placeholder="e.g. your name" autoComplete="off" />

            {chosen.length ? (
              <ol className="pass__list">
                {chosen.map((e) => (
                  <li key={e.id}>
                    <span>{e.name}<small className="mono"> {e.catLabel}{e.time ? ` · ${e.time}` : ''}</small></span>
                    <button type="button" className="mono" onClick={() => { pass.toggle(e.id); setImg(null) }} aria-label={`Remove ${e.name}`}>Remove</button>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="pass__empty">Nothing here yet. Assemble your lineup: in The Dive, tap “Add to my pass” on any event you want to do.</p>
            )}

            {clashes.length > 0 && (
              <p className="notice mono">Time clash: {clashes.map(([a, b]) => `${a.name} ↔ ${b.name}`).join(' · ')}</p>
            )}

            <div className="dive__actions">
              <button type="button" className="btn btn--solid" onClick={build} disabled={busy}>{busy ? 'Drawing…' : 'Make my card'}</button>
              {chosen.length > 0 && <button type="button" className="btn" onClick={() => { pass.clear(); setImg(null) }}>Clear all</button>}
            </div>

            {img && (
              <div className="pass__card">
                <img src={img.url} alt={`INVENTUM pass card for ${name || 'you'}`} />
                <div className="dive__actions">
                  <a className="btn btn--solid" href={img.url} download="inventum-pass.png">Download PNG ↓</a>
                  {typeof navigator.canShare === 'function' && <button type="button" className="btn" onClick={share}>Share</button>}
                </div>
              </div>
            )}
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}
