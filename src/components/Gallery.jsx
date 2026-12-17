import { gallery } from '../config/festData'
import ChapterHead from './ChapterHead'
import SignalArt from './SignalArt'

const SHAPES = ['tall', 'wide', 'sq', 'sq', 'wide', 'tall', 'sq', 'wide']

function Pic({ g, i }) {
  return g.src ? <img src={g.src} alt={g.alt || g.caption} loading="lazy" /> : <SignalArt seed={i + 3} w={480} h={480} count={30} />
}


function Tile({ g, i }) {
  return (
    <figure className={`tile tile--${SHAPES[i % SHAPES.length]} rv rv--clip`} data-reveal style={{ '--d': `${(i % 3) * 110}ms` }} tabIndex={0}>
      <div className="tile__in"><Pic g={g} i={i} /></div>
      <figcaption className="mono">{g.caption}</figcaption>
    </figure>
  )
}

/**
 * A plain grid of frames. No pinned section and no sideways scrolling, so the page scrolls normally
 * and nothing lags. Each frame fades in as it arrives.
 */
export default function Gallery() {
  const hasReal = gallery.some((g) => g.src)
  return (
    <section id="gallery" className="gallery chapter" aria-labelledby="gal-t">
      <div className="wrap">
        <ChapterHead av="gallery" index="07" kicker="Gallery — Captured moments" title={<span id="gal-t">Moments, in transit.</span>}>
          {hasReal ? 'Frames from the festival.' : 'Photographs will replace these placeholders after the event.'}
        </ChapterHead>
        <div className="gallery__grid">{gallery.map((g, i) => <Tile g={g} i={i} key={g.id} />)}</div>
      </div>
    </section>
  )
}
