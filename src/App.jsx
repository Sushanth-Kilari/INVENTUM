import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { store, ticker, pulse } from './lib/store'
import { isLite, onLiteChange } from './lib/lite'
import Chrome from './components/Chrome'
import Cursor from './components/Cursor'
import Hero from './components/Hero'
import About from './components/About'
import Lineup from './components/Lineup'
import NeuroNight from './components/NeuroNight'
import NeuralIndex from './components/NeuralIndex'
import Dive from './components/Dive'
import Schedule from './components/Schedule'
import Register from './components/Register'
import Seam from './components/Seam'
import Team from './components/Team'
import Gallery from './components/Gallery'
import Sponsors from './components/Sponsors'
import Venue from './components/Venue'
import Faq from './components/Faq'
import Footer from './components/Footer'
import SignalArt from './components/SignalArt'
import Warp from './components/Warp'
import TimeLab from './components/TimeLab'
import { initLiquid } from './lib/liquid'
import { initThwip } from './lib/thwip'
import Vibe from './components/Vibe'
import Cosmos from './components/Cosmos'
import Nods from './components/Nods'
import ErrorBoundary from './components/ErrorBoundary'

// The WebGL layer is its own chunk: HTML + type paint first, 3D streams in after.
const NeuralCanvas = lazy(() => import('./three/NeuralCanvas'))

export default function App() {
  const [gl, setGl] = useState('loading') // loading | ready | failed
  const [mount3d, setMount3d] = useState(false)
  const [lite, setLiteState] = useState(isLite())
  const onReady = useCallback(() => setGl('ready'), [])
  const onFail = useCallback(() => setGl('failed'), [])

  // Lite mode swaps the live 3D network for the still poster; turning it off brings 3D back
  useEffect(() => onLiteChange((v) => { setLiteState(v); setGl('loading') }), [])

  // start the 3D chunk once the first frame is on screen
  useEffect(() => {
    const go = () => setMount3d(true)
    const id = 'requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 600 }) : setTimeout(go, 120)
    return () => ('cancelIdleCallback' in window ? cancelIdleCallback(id) : clearTimeout(id))
  }, [])

  // liquid ripple on hover for [data-liquid] elements
  useEffect(() => initLiquid(), [])
  useEffect(() => initThwip(), [])

  // keep the single rAF loop alive for the rail / cursor even if WebGL never starts
  useEffect(() => ticker.add(() => {}), [])

  // the network sits back behind the text, and comes forward only while the page is flying through it
  useEffect(() => {
    const dive = document.getElementById('dive')
    if (!dive || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(([en]) => document.documentElement.classList.toggle('is-diving', en.isIntersecting), { rootMargin: '-45% 0px -45% 0px' })
    io.observe(dive)
    return () => io.disconnect()
  }, [])

  // scroll-reveal for [data-reveal]
  useEffect(() => {
    const els = document.querySelectorAll('[data-reveal]')
    if (store.reduced || !('IntersectionObserver' in window)) {
      els.forEach((e) => e.classList.add('is-in'))
      return
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add('is-in')
            io.unobserve(en.target)
          }
        }),
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    )
    // the first screen fades in straight away: its last row sits too low for the observer's margin to ever catch it
    els.forEach((e) => (e.closest('#hero') ? requestAnimationFrame(() => e.classList.add('is-in')) : io.observe(e)))
    return () => io.disconnect()
  }, [])

  // gentle 3D tilt on cards (fine pointers only)
  useEffect(() => {
    if (!store.fine || store.reduced) return
    const move = (e) => {
      const el = e.target.closest?.('[data-tilt]')
      if (!el) return
      const r = el.getBoundingClientRect()
      el.style.setProperty('--ry', (((e.clientX - r.left) / r.width - 0.5) * 8).toFixed(2) + 'deg')
      el.style.setProperty('--rx', ((0.5 - (e.clientY - r.top) / r.height) * 8).toFixed(2) + 'deg')
    }
    const leave = (e) => {
      const el = e.target.closest?.('[data-tilt]')
      if (el) {
        el.style.setProperty('--rx', '0deg')
        el.style.setProperty('--ry', '0deg')
      }
    }
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerout', leave, { passive: true })
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerout', leave)
    }
  }, [])

  // click / tap anywhere on empty space sends a ripple through the network
  useEffect(() => {
    const down = (e) => {
      if (e.target.closest?.('a, button, input, textarea, [role="button"], [role="dialog"], .exp__rail, .modal')) return
      pulse((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1))
    }
    window.addEventListener('pointerdown', down, { passive: true })
    return () => window.removeEventListener('pointerdown', down)
  }, [])

  return (
    <div className={`app gl-${lite ? 'lite' : gl}`}>
      <Cosmos />
      {/* static poster: shown until WebGL is up, and permanently if it can't run */}
      <div className="poster" aria-hidden="true">
        <SignalArt seed={5} w={1200} h={800} count={90} />
      </div>

      {mount3d && !lite && (
        <ErrorBoundary onError={onFail}>
          <Suspense fallback={null}>
            <NeuralCanvas onReady={onReady} onFail={onFail} />
          </Suspense>
        </ErrorBoundary>
      )}
      <div className="scrim" aria-hidden="true" />

      {/* shared SVG filters: the goo for the ooze button, the ripple for liquid hovers */}
      <svg className="fx-defs" width="0" height="0" aria-hidden="true" focusable="false">
        <defs>
          <filter id="goo" x="-20%" y="-30%" width="140%" height="190%" colorInterpolationFilters="sRGB">
            <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="b" />
            <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" />
          </filter>
          <filter id="liquid" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence id="liquid-turb" type="fractalNoise" baseFrequency="0.012 0.018" numOctaves="2" seed="4" result="n" />
            <feDisplacementMap id="liquid-map" in="SourceGraphic" in2="n" scale="0" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      <Chrome />
      {!lite && <Cursor />}
      <Warp />

      <main id="main">
        <Hero />
        <TimeLab />
        <Seam />
        <About />
        <Lineup />
        <NeuroNight />
        <NeuralIndex />
        <Dive />
        <Vibe />
        <Seam />
        <Schedule />
        <Register />
        <Seam />
        <Team group="faculty" />
        <Team group="students" />
        <Gallery />
        <Nods />
        <Seam />
        <Sponsors />
        <Venue />
        <Faq />
        <Seam />
      </main>
      <Footer />
    </div>
  )
}
