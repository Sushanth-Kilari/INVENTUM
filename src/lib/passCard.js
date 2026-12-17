import { fest } from '../config/festData'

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
const hash = (s) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7)

/** Draws a shareable 1080×1350 pass card. Everything happens in the browser. */
export async function makePassCard({ name, events }) {
  try {
    await document.fonts.load("800 120px 'Bricolage Grotesque Variable'")
    await document.fonts.load("500 28px 'JetBrains Mono Variable'")
  } catch {}
  const W = 1080
  const H = 1350
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')
  g.fillStyle = '#0C1712'
  g.fillRect(0, 0, W, H)

  // a little network, unique to the name
  const r = rng(hash(name || 'inventum'))
  const nodes = Array.from({ length: 46 }, () => ({ x: 60 + r() * (W - 120), y: 60 + r() * 500 }))
  g.strokeStyle = 'rgba(189,215,200,.35)'
  g.lineWidth = 1.5
  nodes.forEach((a, i) => {
    nodes
      .map((b, j) => ({ j, d: (a.x - b.x) ** 2 + (a.y - b.y) ** 2 }))
      .filter((o) => o.j !== i)
      .sort((p, q) => p.d - q.d)
      .slice(0, 2)
      .forEach((o) => {
        g.beginPath()
        g.moveTo(a.x, a.y)
        g.lineTo(nodes[o.j].x, nodes[o.j].y)
        g.stroke()
      })
  })
  const path = [...nodes].sort((a, b) => a.x - b.x).filter((_, i) => i % 6 === 0)
  const lg = g.createLinearGradient(path[0].x, 0, path[path.length - 1].x + 1, 0)
  lg.addColorStop(0, '#F6FDF8')
  lg.addColorStop(1, '#BDD7C8')
  g.strokeStyle = lg
  g.lineWidth = 4
  g.lineJoin = 'round'
  g.beginPath()
  path.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)))
  g.stroke()
  g.fillStyle = '#F6FDF8'
  nodes.forEach((n) => {
    g.beginPath()
    g.arc(n.x, n.y, 4, 0, 7)
    g.fill()
  })
  g.fillStyle = '#BDD7C8'
  const end = path[path.length - 1]
  g.beginPath()
  g.arc(end.x, end.y, 11, 0, 7)
  g.fill()

  // type
  g.textBaseline = 'alphabetic'
  g.fillStyle = '#F6FDF8'
  g.font = "800 158px 'Bricolage Grotesque Variable', Arial Narrow, sans-serif"
  g.fillText(fest.name, 64, 800)
  g.fillStyle = '#BDD7C8'
  g.font = "500 28px 'JetBrains Mono Variable', monospace"
  g.fillText(`${fest.department}  ·  ${fest.institution}  ·  MY PASS`, 72, 852)

  g.fillStyle = '#F6FDF8'
  g.font = "700 72px 'Bricolage Grotesque Variable', sans-serif"
  g.fillText((name || 'Your name').slice(0, 24), 72, 960)

  g.font = "500 30px 'JetBrains Mono Variable', monospace"
  const shown = events.slice(0, 7)
  shown.forEach((e, i) => {
    const y = 1034 + i * 38
    g.fillStyle = '#F6FDF8'
    g.fillText(String(i + 1).padStart(2, '0'), 72, y)
    g.fillStyle = '#F6FDF8'
    g.fillText(e.name.slice(0, 38), 140, y)
  })
  if (events.length > shown.length) {
    g.fillStyle = '#BDD7C8'
    g.fillText(`+ ${events.length - shown.length} more`, 140, 1034 + shown.length * 38)
  }
  if (!events.length) {
    g.fillStyle = '#BDD7C8'
    g.fillText('No events picked yet', 72, 1034)
  }

  g.fillStyle = '#BDD7C8'
  g.font = "500 24px 'JetBrains Mono Variable', monospace"
  g.fillText(fest.tagline.toUpperCase(), 72, H - 48)

  return new Promise((res) => c.toBlob((b) => res(b), 'image/png'))
}
