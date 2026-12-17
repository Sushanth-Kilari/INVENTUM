import { useEffect, useState } from 'react'
import { store } from '../lib/store'
import { isLite, onLiteChange } from '../lib/lite'

/** true when heavy motion should be off: Lite mode or reduced motion. Updates live when Lite is toggled. */
export function useStill() {
  const [lite, setLite] = useState(isLite())
  useEffect(() => onLiteChange(setLite), [])
  return lite || store.reduced
}
