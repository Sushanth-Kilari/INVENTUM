import Sculpt from './Sculpt'

/** `art` names the light sculpture that stands beside the heading (see Sculpt.jsx). */
export default function ChapterHead({ index, kicker, title, children, art }) {
  return (
    <header className={`chead${art ? ' chead--art' : ''}`}>
      {art && <Sculpt kind={art} />}
      <p className="chead__k mono rv" data-reveal>
        <span className="chead__i">{index}</span>
        <span className="chead__line" />
        {kicker}
      </p>
      <h2 className="chead__t rv" data-reveal>{title}</h2>
      {children && <p className="chead__p rv" data-reveal>{children}</p>}
    </header>
  )
}
