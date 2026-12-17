import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { fest, chapters } from '../config/festData'
import { store } from '../lib/store'
import { Mark } from './Chrome'
import Hunt from './Hunt'

gsap.registerPlugin(ScrollTrigger)

/**
 * The timelines, ending. Sixteen of them fall from the top of the page, join in pairs, then pairs of pairs, until one
 * trunk is left, and it runs into the phoenix.
 */
const wob = (i, k) => (((i * 73 + k * 41) % 29) / 29 - 0.5) * 2 // the same "random" kinks on every visit
const limb = ([x0, y0], [x1, y1], i = 0) =>
  `M${x0},${y0} C${x0 + wob(i, 1) * 34},${y0 + (y1 - y0) * 0.55} ${x1 + (x0 - x1) * 0.12},${y1 - (y1 - y0) * 0.6} ${x1},${y1}`

const TREE = (() => {
  let row = Array.from({ length: 16 }, (_, i) => [Math.round(14 + (i / 15) * 972 + wob(i, 2) * 14), 0])
  const levels = []
  const knots = []
  for (const [depth, y] of [[0, 104], [1, 178], [2, 232], [3, 268]]) {
    const next = []
    const paths = []
    for (let i = 0; i < row.length; i += 2) {
      const [a, b] = [row[i], row[i + 1]]
      // each join is drawn in toward the middle of the page
      const mid = (a[0] + b[0]) / 2
      const join = [Math.round(mid + (500 - mid) * 0.22 + wob(i, depth) * 12), y + Math.round(wob(i + depth, 3) * 9)]
      if (depth === 3) join.splice(0, 2, 500, y)
      paths.push(limb(a, join, i + depth * 16), limb(b, join, i + 1 + depth * 16))
      next.push(join)
      knots.push([...join, depth])
    }
    levels.push(paths)
    row = next
  }
  levels.push(['M500,268 C500,278 500,288 500,300'])
  return { levels, knots }
})()

// short side shoots that go nowhere: the "what if" lines
const SHOOTS = ['M118,42C150,58 138,84 172,92', 'M300,60C268,82 282,108 252,116', 'M432,128C404,146 410,168 386,172',
  'M566,126C594,142 590,166 618,170', 'M704,58C736,76 722,104 756,114', 'M884,44C850,60 862,88 828,96']

export default function Footer() {
  const root = useRef(null)

  useLayoutEffect(() => {
    if (store.reduced) {
      root.current.querySelectorAll('.conv__draw path').forEach((p) => (p.style.strokeDashoffset = 0))
      return
    }
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.conv__draw path',
        { strokeDashoffset: 1 },
        {
          strokeDashoffset: 0,
          ease: 'none',
          stagger: 0.02,
          scrollTrigger: { trigger: root.current, start: 'top 90%', end: 'top 20%', scrub: true },
        },
      )
      gsap.fromTo(
        '.footer__mark',
        { scale: 0.6, opacity: 0.2 },
        { scale: 1, opacity: 1, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top 60%', end: 'top 10%', scrub: true } },
      )
    }, root)
    return () => ctx.revert()
  }, [])

  const { contact } = fest
  return (
    <footer id="footer" className="footer chapter" ref={root}>
      <svg className="conv" viewBox="0 0 1000 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        {TREE.levels.map((paths, depth) => (
          <g key={depth} className={`conv__draw conv__l${depth}`}>
            {paths.map((d, i) => <path key={`g${i}`} d={d} pathLength="1" className="conv__glow" />)}
            {paths.map((d, i) => <path key={i} d={d} pathLength="1" className="conv__limb" />)}
          </g>
        ))}
        {SHOOTS.map((d, i) => <path key={i} d={d} className="conv__shoot" />)}
        {/* light running down every branch toward the crest */}
        {TREE.levels.flat().map((d, i) => <path key={i} d={d} className="conv__flow" style={{ animationDelay: `${-(i % 7) * 0.37}s` }} />)}
        {TREE.knots.map(([x, y, depth], i) => <circle key={i} cx={x} cy={y} r={2.6 + depth * 1.3} className="conv__knot" />)}
      </svg>

      <div className="footer__core">
        <div className="footer__mark"><Mark size={220} /></div>
        <p className="mono footer__k">The final connection</p>
        <p className="footer__word" aria-label="INVENTUM">INVENTUM</p>
        <p className="footer__tag">{fest.tagline}</p>
      </div>

      <div className="wrap"><Hunt /></div>

      <div className="wrap footer__grid">
        <div>
          <h3 className="mono">Chapters</h3>
          <ul className="footer__links">
            {chapters.filter((c) => c.id !== 'hero' && c.id !== 'footer').map((c) => (
              <li key={c.id}><a href={`#${c.id}`}>{c.label}</a></li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mono">Contact</h3>
          <ul className="footer__links">
            <li><a href="#students">Student coordinators</a></li>
            <li><a href="#team">Faculty coordinators</a></li>
            <li>{contact.email ? <a href={`mailto:${contact.email}`}>{contact.email}</a> : <span className="tba">Email to be announced</span>}</li>
            <li>{contact.phone ? <a href={`tel:${contact.phone}`}>{contact.phone}</a> : <span className="tba">Phone to be announced</span>}</li>
            <li>{contact.instagram ? <a href={contact.instagram} target="_blank" rel="noopener noreferrer">Instagram</a> : <span className="tba">Social links to be announced</span>}</li>
          </ul>
        </div>
        <div>
          <h3 className="mono">Organised by</h3>
          <p className="footer__org">{fest.departmentLong}<br />{fest.institutionLong}<br />{fest.city}</p>
          <p className="footer__org footer__aud">{fest.audience}</p>
          <ul className="footer__links">
            <li><a href={fest.website} target="_blank" rel="noopener noreferrer">College website ↗</a></li>
          </ul>
        </div>
      </div>

      <div className="wrap">
        <p className="mono foot-note">Made with a lot of group chats and not enough sleep.</p>
        <p className="mono foot-note foot-note--fine">Doomsday-inspired fan design for a college fest, with original artwork. Not affiliated with or endorsed by Marvel or Disney.
        </p>
        <p className="mono foot-note foot-note--fine">Privacy: this site has no sign-in, tracking or adverts. Your pass and hunt progress stay in your own browser.</p>
        <div className="credit">
          <p className="mono credit__k">Designed &amp; built by</p>
          <p className="credit__name">{fest.builtBy.name}</p>
          <p className="mono credit__cls">{fest.builtBy.cls} · {fest.department} · {fest.institution}</p>
          <p className="credit__motto">Hell answers to me.</p>
          <ul className="credit__stack mono" aria-label="Built with">
            {['React', 'Three.js + custom GLSL shaders', 'GSAP ScrollTrigger', 'Vite'].map((t) => <li key={t}>{t}</li>)}
          </ul>
          <p className="credit__note">The network behind this page is drawn live in your browser — nothing in it is a video or an image.</p>
        </div>
      </div>

      <p className="footer__legal mono">
        <span>© {new Date().getFullYear()} {fest.name} · {fest.department} · {fest.institution} · built by {fest.builtBy.name} · no timelines were harmed</span>
        <a href="#hero">Back to the signal ↑</a>
      </p>
    </footer>
  )
}
