import { useEffect, useRef, useState } from 'react'
import { fest } from '../config/festData'
import { store, ticker, pulse } from '../lib/store'

/**
 * A small Darkhold hanging in the hero, on a real bungee chain.
 *  - drag it anywhere and let go: it springs back, and a hard pull sends a ripple through the network,
 *  - tap it (or press Enter) and it talks, offering to drop you somewhere,
 *  - left alone it sways and leans toward the cursor.
 */
const daysLeft = () => Math.max(0, Math.floor((new Date(fest.startsAt).getTime() - Date.now()) / 864e5))

const LINES = [
  () => ({ say: 'Hey! Pull me down and let go.' }),
  () => ({ say: `Doomsday in ${daysLeft()} days. The book is sure.` }),
  () => ({ say: 'Want to see the events?', go: 'events' }),
  () => ({ say: 'Care to bend time?', go: 'anatomy' }),
  () => ({ say: 'The book is waiting.', go: 'darkhold' }),
  () => ({ say: 'Three days, three timelines. Look.', go: 'schedule' }),
  () => ({ say: 'Try the Visor button. Something is hidden.' }),
  () => ({ say: 'Two worlds, one campus. Brace yourself.' }),
  () => ({ say: 'The forge never sleeps. Neither do coders.' }),
]

export default function Dangler() {
  const anchor = useRef(null)
  const thread = useRef(null)
  const body = useRef(null)
  const bubble = useRef(null)
  const [msg, setMsg] = useState(null)
  const [touched, setTouched] = useState(false)
  const turn = useRef(0)
  const S = useRef({ x: 0, y: 0, vx: 0, vy: 0, t: 0, drag: false, moved: 0, sx: 0, sy: 0, tx: 0, ty: 0, look: 0 })

  useEffect(() => {
    const s = S.current
    const look = (e) => { s.look = store.fine ? (e.clientX / window.innerWidth - 0.5) * 16 : 0 }
    window.addEventListener('pointermove', look, { passive: true })
    const stop = ticker.add((dt) => {
      if (window.scrollY > window.innerHeight * 1.1 && !s.drag) return
      const step = Math.min(dt, 0.033)
      s.t += step
      const rest = anchor.current.dataset.len ? Number(anchor.current.dataset.len) : 130
      if (s.drag) {
        s.vx = (s.tx - s.x) / Math.max(step, 0.008) * 0.35
        s.vy = (s.ty - s.y) / Math.max(step, 0.008) * 0.35
        s.x = s.tx
        s.y = s.ty
      } else {
        const idle = store.reduced ? 0 : Math.sin(s.t * 1.15) * 13 + s.look
        s.vx += (-26 * (s.x - idle) - 2.2 * s.vx) * step
        s.vy += (-60 * s.y - (store.reduced ? 16 : 3.4) * s.vy) * step
        s.x += s.vx * step
        s.y += s.vy * step
      }
      const dy = rest + s.y
      const len = Math.hypot(s.x, dy)
      const angle = Math.atan2(-s.x, dy) // the chain and the book tilt together
      thread.current.style.height = `${len.toFixed(1)}px`
      thread.current.style.transform = `rotate(${angle.toFixed(4)}rad)`
      body.current.style.transform = `translate(${s.x.toFixed(1)}px, ${dy.toFixed(1)}px) rotate(${(angle * 0.8).toFixed(4)}rad)`
      if (bubble.current) bubble.current.style.transform = `translate(${s.x.toFixed(1)}px, ${dy.toFixed(1)}px)`
    })
    // thread length follows the screen height
    const size = () => { if (anchor.current) anchor.current.dataset.len = Math.round(Math.min(170, Math.max(90, window.innerHeight * 0.16))) }
    size()
    window.addEventListener('resize', size)
    return () => {
      stop()
      window.removeEventListener('pointermove', look)
      window.removeEventListener('resize', size)
    }
  }, [])

  useEffect(() => {
    if (!msg) return
    const id = setTimeout(() => setMsg(null), 6000)
    return () => clearTimeout(id)
  }, [msg])

  const speak = () => {
    setTouched(true)
    setMsg(LINES[turn.current++ % LINES.length]())
    S.current.vy += 520 // a happy little drop
  }

  const down = (e) => {
    if (e.button !== 0) return
    e.preventDefault() // otherwise dragging highlights the headline
    window.getSelection?.()?.removeAllRanges()
    const s = S.current
    s.drag = true; s.moved = 0; s.sx = e.clientX; s.sy = e.clientY; s.tx = s.x; s.ty = s.y
    s.ox = s.x; s.oy = s.y
    e.currentTarget.setPointerCapture(e.pointerId)
    setTouched(true)
  }
  const move = (e) => {
    const s = S.current
    if (!s.drag) return
    const dx = e.clientX - s.sx
    const dy = e.clientY - s.sy
    s.moved = Math.max(s.moved, Math.hypot(dx, dy))
    const rest = Number(anchor.current.dataset.len)
    s.tx = s.ox + dx
    s.ty = Math.max(30 - rest, s.oy + dy)
    if (s.moved > 8 && msg) setMsg(null)
  }
  const up = (e) => {
    const s = S.current
    if (!s.drag) return
    s.drag = false
    if (e.type === 'pointercancel') return
    if (s.moved < 8) return speak()
    if (Math.hypot(s.x, s.y) > 170) {
      const r = body.current.getBoundingClientRect()
      pulse((r.left / window.innerWidth) * 2 - 1, -((r.top / window.innerHeight) * 2 - 1))
      setMsg({ say: 'Incursion! You shook both worlds.' })
      if (!store.reduced && navigator.vibrate) navigator.vibrate(20)
    }
  }

  const take = () => {
    const id = msg.go
    setMsg(null)
    document.getElementById(id)?.scrollIntoView({ behavior: store.reduced ? 'auto' : 'smooth' })
  }

  return (
    <div className="dgl" ref={anchor}>
      <span className="dgl__thread" ref={thread} aria-hidden="true" />
      <button
        type="button"
        ref={body}
        className="dgl__spider"
        aria-label="The hanging Darkhold. Press to hear from it."
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onClick={(e) => e.detail === 0 && speak()}
      >
        <span className="dangle__s" />
        {!touched && <span className="dgl__tip mono" aria-hidden="true">pull me</span>}
      </button>
      <div className="dgl__bubble" ref={bubble} role="status">
        {msg && (
          <div className="dgl__say mono">
            <p>{msg.say}</p>
            {msg.go && <button type="button" onClick={take}>Take me →</button>}
          </div>
        )}
      </div>
    </div>
  )
}
