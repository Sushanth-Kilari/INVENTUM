import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { store } from '../lib/store'
import ChapterHead from './ChapterHead'
import { fest } from '../config/festData'

gsap.registerPlugin(ScrollTrigger)

// Short and loud. Keep the word "question": the word hunt points at it.
const PARTS = [
  ['Machines learn. So do we.', ''],
  ['Build something.', 'prime'],
  ['Break something.', 'alt'],
  ['Leave with a better question.', 'gold'],
]
const STATEMENT = PARTS.map(([t]) => t).join(' ')

export default function About() {
  const root = useRef(null)

  useLayoutEffect(() => {
    if (store.reduced) return
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.about__w',
        { opacity: 0.26 },
        {
          opacity: 1,
          ease: 'none',
          stagger: 0.08,
          scrollTrigger: { trigger: '.about__statement', start: 'top 82%', end: 'bottom 48%', scrub: true },
        },
      )
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <section id="about" className="about chapter" ref={root} aria-labelledby="about-t">
      <div className="wrap">
        <ChapterHead art="origin" index="01" kicker="The Origin" title={<span id="about-t">Every network begins with one connection.</span>}>
          {fest.name} is the technical fest of the Department of {fest.department} at {fest.institutionLong} ({fest.institution}), Visakhapatnam, on {fest.dateLabel}.
        </ChapterHead>

        <p className="about__statement" aria-label={STATEMENT}>
          {PARTS.map(([t, tone], p) => (
            <span className="about__line" key={p} aria-hidden="true">
              {t.split(' ').map((w, i) => (
                <span className={`about__w${tone ? ` about__w--${tone}` : ''}`} key={i}>{w} </span>
              ))}
            </span>
          ))}
        </p>

        <ul className="about__cols">
          {[
            ['Compete', 'Coding rounds, AI and ML contests and technical challenges.'],
            ['Learn', 'Pick up new skills from every round, and from the people around you.'],
            ['Connect', 'Meet the department, the coordinators and fellow builders.'],
          ].map(([t, d], i) => (
            <li key={t} className="about__col rv" data-reveal style={{ '--d': `${i * 90}ms` }}>
              <span className="mono">0{i + 1}</span>
              <h3>{t}</h3>
              <p>{d}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
