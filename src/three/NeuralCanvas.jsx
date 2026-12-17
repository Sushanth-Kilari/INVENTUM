import { useEffect, useRef, useState } from 'react'
import { store, ticker, pulse } from '../lib/store'
import { createNeuralScene } from './NeuralScene'
import { playTick } from '../lib/sound'
import { diveOrder, goToStop } from '../lib/dive'
import { categories, events, schedule, experiences, fest } from '../config/festData'

/** Hotspots hung on real nodes of the 3D network. Each links to a chapter. */
const HOTSPOTS = [
  { id: 'about', layer: 1, label: 'The Origin', line: `${fest.department} · ${fest.institution}` },
  { id: 'events', layer: 2, label: 'Doom Core', line: `${categories.length} categories · ${events.length} event slots` },
  { id: 'schedule', layer: 3, label: 'The Timeline', line: `${schedule.length} days · timings to be announced` },
  { id: 'experiences', layer: 4, label: 'Experiences', line: `${experiences.length} workshop & talk slots` },
  { id: 'team', layer: 5, label: 'Faculty', line: 'The faculty who guide INVENTUM' },
  { id: 'students', layer: 6, label: 'Students', line: 'Convenors & student coordinators' },
  { id: 'venue', layer: 7, label: 'On campus', line: `${fest.institution}, ${fest.city.split(',')[0]}` },
]

function detectTier() {
  const mobile = window.matchMedia('(max-width: 820px)').matches || !store.fine
  const mem = navigator.deviceMemory || 4
  const cores = navigator.hardwareConcurrency || 4
  if (store.reduced) return { tier: mobile ? 'low' : 'mid', onDemand: true }
  if (mobile && (mem <= 2 || cores <= 4)) return { tier: 'low', onDemand: mem <= 2 }
  if (mobile) return { tier: 'low', onDemand: false }
  if (mem <= 4 || cores <= 4) return { tier: 'mid', onDemand: false }
  return { tier: 'high', onDemand: false }
}

export default function NeuralCanvas({ onReady, onFail }) {
  const canvasRef = useRef(null)
  const keyRefs = useRef([])
  const evRefs = useRef([])
  const [open, setOpen] = useState(null)

  useEffect(() => {
    let scene
    try {
      const { tier, onDemand } = detectTier()
      scene = createNeuralScene(canvasRef.current, {
        tier,
        onDemand,
        store,
        ticker,
        keyEls: keyRefs.current,
        keyLayers: HOTSPOTS.map((h) => h.layer),
        diveEvents: diveOrder.map((e) => ({ cat: e.cat })),
        catCount: categories.length,
        eventEls: evRefs.current,
      })
      onReady?.()
    } catch (err) {
      console.warn('[INVENTUM] WebGL unavailable, using static backdrop.', err)
      onFail?.()
    }
    return () => {
      try {
        scene?.dispose()
      } catch (err) {
        console.warn('[INVENTUM] 3D cleanup skipped.', err)
      }
    }
  }, [onReady, onFail])

  // close an open hotspot card on outside tap / Escape
  useEffect(() => {
    if (!open) return
    const off = (e) => {
      if (e.type === 'keydown' && e.key !== 'Escape') return
      if (e.type === 'pointerdown' && e.target.closest?.('.hotspot')) return
      setOpen(null)
    }
    window.addEventListener('pointerdown', off)
    window.addEventListener('keydown', off)
    return () => {
      window.removeEventListener('pointerdown', off)
      window.removeEventListener('keydown', off)
    }
  }, [open])

  return (
    <>
      <canvas ref={canvasRef} className="neural-canvas" aria-hidden="true" />
      <div className="evmarks" aria-label="Events in the network">
        {diveOrder.map((e, i) => (
          <div key={e.id} className="evmark" ref={(el) => (evRefs.current[i] = el)} style={{ visibility: 'hidden' }}>
            <button type="button" className="evmark__node" aria-label={`Fly to ${e.name}`} onClick={() => goToStop(i)} />
            <span className="evmark__label mono">{e.name}</span>
          </div>
        ))}
      </div>
      <div className="hotspots" aria-label="Explore the network">
        {HOTSPOTS.map((h, i) => (
          <div
            key={h.id}
            className={`hotspot${open === h.id ? ' is-open' : ''}`}
            ref={(el) => (keyRefs.current[i] = el)}
            style={{ visibility: 'hidden' }}
          >
            <button
              type="button"
              className="hotspot__node"
              aria-expanded={open === h.id}
              aria-label={`${h.label}: ${h.line}`}
              onClick={(e) => {
                setOpen(open === h.id ? null : h.id)
                const r = e.currentTarget.getBoundingClientRect()
                pulse(((r.left + r.width / 2) / window.innerWidth) * 2 - 1, -(((r.top + r.height / 2) / window.innerHeight) * 2 - 1))
                playTick(i)
              }}
            >
              <span className="hotspot__ring" />
              <span className="hotspot__dot" />
            </button>
            <div className="hotspot__card" role="group">
              <span className="mono">{String(i + 1).padStart(2, '0')} / {h.id}</span>
              <strong>{h.label}</strong>
              <span>{h.line}</span>
              <a href={`#${h.id}`} onClick={() => setOpen(null)}>
                Travel there <span aria-hidden="true">→</span>
              </a>
            </div>
          </div>
        ))}
      </div>
    </>
  )
}
