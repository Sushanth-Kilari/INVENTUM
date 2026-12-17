
export default function ChapterHead({ index, kicker, title, children, av }) {
  return (
    <header className="chead">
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
