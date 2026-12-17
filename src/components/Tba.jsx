/** Renders a value, or a clearly-marked "to be announced" placeholder. */
export default function Tba({ v, label = 'To be announced' }) {
  return v ? <>{v}</> : <span className="tba">{label}</span>
}
