import { useEffect, useRef } from 'react'

/** A thin crackling seam between two chapters: a line, a light running along it, a few sparks lifting off. Decoration only. */
export default function Seam() {
  const root = useRef(null)

  useEffect(() => {
    // it only moves while it is on screen
    const io = new IntersectionObserver(([e]) => root.current?.classList.toggle('is-on', e.isIntersecting), { rootMargin: '120px' })
    io.observe(root.current)
    return () => io.disconnect()
  }, [])

  return (
    <div className="seam" ref={root} aria-hidden="true">
      <div className="seam__in">
        <b className="seam__line" />
        <b className="seam__run" />
        <b className="seam__node" />
        <i style={{ '--x': '18%', '--d': '3.4s', '--w': '0s' }} />
        <i style={{ '--x': '37%', '--d': '4.1s', '--w': '1.1s' }} />
        <i style={{ '--x': '50%', '--d': '3.1s', '--w': '0.4s' }} />
        <i style={{ '--x': '63%', '--d': '4.6s', '--w': '1.9s' }} />
        <i style={{ '--x': '82%', '--d': '3.7s', '--w': '0.8s' }} />
      </div>
    </div>
  )
}
