/**
 * A slightly tilted ticker strip that sits between sections. Pure CSS motion; paused in Lite mode
 * and with reduced motion. The words are just for fun (a little Telugu, a little English).
 */
export default function Marquee({ words, tone = 'lemon', flip = false }) {
  const row = (k) => (
    <span className="marq__row" aria-hidden={k ? 'true' : undefined} key={k}>
      {words.map((w, i) => (
        <span className="marq__w" key={i}>
          {w}
          <i className="marq__star" aria-hidden="true">✦</i>
        </span>
      ))}
    </span>
  )
  return (
    <div className="marqw" role="presentation">
      <div className={`marq marq--${tone}${flip ? ' marq--flip' : ''}`}>
        <span className="sr-only">{words.join('. ')}</span>
        <div className="marq__track" aria-hidden="true">
          {row(0)}
          {row(1)}
        </div>
      </div>
    </div>
  )
}
