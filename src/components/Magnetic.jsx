import { useMagnetic } from '../hooks/useMagnetic'

/** <Magnetic as="a" className="btn" href="#x">…</Magnetic> */
export default function Magnetic({ as: Tag = 'button', strength = 0.32, className = '', children, ...rest }) {
  const ref = useMagnetic(strength)
  return (
    <Tag ref={ref} className={`magnetic ${className}`} {...rest}>
      {children}
    </Tag>
  )
}
