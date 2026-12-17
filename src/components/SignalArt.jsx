import { useMemo } from 'react'

function rng(seed) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Procedural "captured signal": a seeded little network with one red path. Used where no photo exists yet. */
export default function SignalArt({ seed = 1, w = 400, h = 300, count = 26, className = '' }) {
  const { nodes, edges, path } = useMemo(() => {
    const r = rng(seed * 7919)
    const nodes = Array.from({ length: count }, () => ({ x: 14 + r() * (w - 28), y: 14 + r() * (h - 28), s: 1 + r() * 2.2 }))
    const edges = []
    nodes.forEach((a, i) => {
      nodes
        .map((b, j) => ({ j, d: (a.x - b.x) ** 2 + (a.y - b.y) ** 2 }))
        .filter((o) => o.j !== i)
        .sort((p, q) => p.d - q.d)
        .slice(0, 2)
        .forEach((o) => i < o.j && edges.push([a, nodes[o.j]]))
    })
    const sorted = [...nodes].sort((a, b) => a.x - b.x)
    const pick = sorted.filter((_, i) => i % Math.ceil(count / 7) === 0)
    const path = pick.map((n, i) => `${i ? 'L' : 'M'}${n.x.toFixed(1)},${n.y.toFixed(1)}`).join(' ')
    return { nodes, edges, path }
  }, [seed, w, h, count])

  return (
    <svg className={`sigart ${className}`} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {edges.map(([a, b], i) => (
        <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="sigart__e" />
      ))}
      <path d={path} className="sigart__p" pathLength="1" />
      {nodes.map((n, i) => (
        <circle key={i} cx={n.x} cy={n.y} r={n.s} className="sigart__n" />
      ))}
    </svg>
  )
}
