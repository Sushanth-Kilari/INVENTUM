import { faq } from '../config/festData'
import ChapterHead from './ChapterHead'
import Countdown from './Countdown'

export default function Faq() {
  return (
    <section id="faq" className="faq chapter" aria-labelledby="faq-t">
      <div className="wrap">
        <ChapterHead art="faq" index="09" kicker="FAQ — Common questions" title={<span id="faq-t">Questions, answered.</span>}>
          The things everyone asks first. Anything not confirmed yet says so, and fills in once it is.
        </ChapterHead>

        <Countdown band />

        <div className="faq__list">
          {faq.map((f, i) => (
            <details key={f.q} name="faq" className="faq__item rv" data-reveal style={{ '--d': `${Math.min(i, 6) * 40}ms` }}>
              <summary>
                <span className="faq__n mono">{String(i + 1).padStart(2, '0')}</span>
                <span className="faq__q">{f.q}</span>
                <span className="faq__plus" aria-hidden="true" />
              </summary>
              <div className="faq__a">
                <p>{f.a}</p>
                {f.link && <a className="faq__link mono" href={f.link.href}>{f.link.label} <span aria-hidden="true">→</span></a>}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
