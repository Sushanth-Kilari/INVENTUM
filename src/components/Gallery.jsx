import { useEffect, useRef } from 'react'
import { gallery } from '../config/festData'
import { ticker } from '../lib/store'
import { useStill } from '../hooks/useStill'
import ChapterHead from './ChapterHead'
import SignalArt from './SignalArt'

const SHAPES = ['tall', 'wide', 'sq', 'sq', 'wide', 'tall', 'sq', 'wide']

function Pic({ g, i }) {
  return g.src ? <img src={g.src} alt={g.alt || g.caption} loading="lazy" /> : <SignalArt seed={i + 3} w={480} h={480} count={30} />
}

/** Lite / reduced-motion fallback: the plain grid. */
function Tile({ g, i }) {
  return (
    <figure className={`tile tile--${SHAPES[i % SHAPES.length]} rv rv--clip`} data-reveal style={{ '--d': `${(i % 3) * 110}ms` }} tabIndex={0}>
      <div className="tile__in"><Pic g={g} i={i} /></div>
      <figcaption className="mono">{g.caption}</figcaption>
    </figure>
  )
}

/**
 * The photos travel along one line. The section is tall and its stage sticks while scrolling carries the row
 * sideways, so one frame at a time arrives in the middle, full size, with its neighbours waiting on either side.
 * Press or tab to a frame to bring it to the middle.
 */
export default function Gallery() {
  const hasReal = gallery.some((g) => g.src)
  const still = useStill()
  const root = useRef(null)
  const row = useRef(null)
  const dots = useRef(null)
  const n = gallery.length

  useEffect(() => {
    if (still) return
    const el = root.current
    let pos = null // which frame is in the middle, as a fraction: 2.5 is half way from the third to the fourth
    return ticker.add((dt) => {
      const r = el.getBoundingClientRect()
      const vh = window.innerHeight
      if (r.bottom < -50 || r.top > vh + 50) return
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - vh)))
      const want = p * (n - 1)
      // glide after the scroll, so a mouse wheel's steps do not show
      pos = pos === null ? want : pos + (want - pos) * (1 - Math.exp(-Math.max(0, dt) * 11))
      const cards = row.current.children
      const step = cards[1].offsetLeft - cards[0].offsetLeft
      row.current.style.transform = `translate3d(${(-pos * step).toFixed(1)}px,0,0)`
      const near = Math.round(pos)
      for (let i = 0; i < cards.length; i++) {
        const d = Math.min(1.6, Math.abs(i - pos))
        cards[i].style.scale = (1 - d * 0.1).toFixed(3)
        cards[i].style.opacity = (1 - d * 0.36).toFixed(3)
        dots.current.children[i].classList.toggle('is-on', i === near)
      }
    })
  }, [still, n])

  const bring = (i) => () => {
    const el = root.current
    const top = el.getBoundingClientRect().top + window.scrollY
    window.scrollTo({ top: top + (i / (n - 1)) * (el.offsetHeight - window.innerHeight), behavior: 'smooth' })
  }

  return (
    <section id="gallery" className={`gallery chapter${still ? '' : ' filmrow'}`} ref={root} aria-labelledby="gal-t">
      {still ? (
        <div className="wrap">
          <ChapterHead av="gallery" index="07" kicker="Gallery — Captured moments" title={<span id="gal-t">Moments, in transit.</span>}>
            {hasReal ? 'Frames from the festival.' : 'Photographs will replace these placeholders after the event.'}
          </ChapterHead>
          <div className="gallery__grid">{gallery.map((g, i) => <Tile g={g} i={i} key={g.id} />)}</div>
        </div>
      ) : (
        <div className="filmrow__stick">
          <div className="wrap filmrow__head">
            <ChapterHead av="gallery" index="07" kicker="Gallery — Captured moments" title={<span id="gal-t">Moments, in transit.</span>}>
              {hasReal ? 'Frames from the festival. Keep scrolling and they pass by.' : 'Photographs will replace these placeholders after the event.'}
            </ChapterHead>
          </div>
          <div className="filmrow__view">
            <div className="filmrow__row" ref={row}>
              {gallery.map((g, i) => (
                <figure className="filmrow__f" key={g.id} data-liquid tabIndex={0} onFocus={bring(i)}>
                  <div className="liquid-t"><Pic g={g} i={i} /></div>
                  <figcaption className="mono">{g.caption}</figcaption>
                </figure>
              ))}
            </div>
          </div>
          <div className="filmrow__line" ref={dots} aria-hidden="true">
            {gallery.map((g) => <i key={g.id} />)}
          </div>
        </div>
      )}
    </section>
  )
}
