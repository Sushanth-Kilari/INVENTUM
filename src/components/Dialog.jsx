import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

/** Accessible dialog: focus trap, Esc, backdrop click, scroll lock, focus restore. */
export default function Dialog({ labelledBy, onClose, className = '', children }) {
  const ref = useRef(null)
  const closeBtn = useRef(null)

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

  // on <body>: inside <main> the top bar and the network labels would sit on top of it
  return createPortal(
    <div className="modal" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal__panel ${className}`} role="dialog" aria-modal="true" aria-labelledby={labelledBy} ref={ref}>
        <button type="button" className="modal__close mono" ref={closeBtn} onClick={onClose}>
          Close <span aria-hidden="true">✕</span>
        </button>
        {children}
      </div>
    </div>,
    document.body,
  )
}
