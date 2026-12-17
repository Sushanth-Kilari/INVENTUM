import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { events, fest } from '../config/festData'
import { store, ticker } from '../lib/store'
import { diveToEvent } from '../lib/dive'

const HIDING = ['anatomy', 'events', 'schedule', 'experiences', 'gallery', 'sponsors', 'venue', 'faq']
const daysLeft = () => Math.max(0, Math.floor((new Date(fest.startsAt).getTime() - Date.now()) / 864e5))
const go = (id) => document.getElementById(id)?.scrollIntoView({ behavior: store.reduced ? 'auto' : 'smooth' })

/**
 * Smart-glasses mode: lenses over the page, a lock-on box around whatever you point at, a few commands,
 * and a game of "find the emerald shard". Our own assistant; nothing here leaves the browser.
 */
export default function Visor() {
  const [on, setOn] = useState(false)
  const [say, setSay] = useState('')
  const [spot, setSpot] = useState(null) // the section element the shard is hiding in
  const [finds, setFinds] = useState(0)
  const lock = useRef(null)
  const signal = useRef(null)
  const spy = useRef(null)
  const [inDive, setInDive] = useState(false)

  // the dive has its own controls along the bottom, so the visor button steps aside there
  useEffect(() => {
    const el = document.getElementById('dive')
    if (!el || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(([en]) => setInDive(en.isIntersecting), { rootMargin: '-48% 0px -48% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const open = () => {
    setSay('Visor online. What do you need?')
    setOn(true)
  }
  const close = () => {
    setOn(false)
    setSpot(null)
  }

  useEffect(() => {
    document.documentElement.classList.toggle('visor-on', on)
    if (!on) return
    const key = (e) => e.key === 'Escape' && close()
    const aim = (e) => {
      const box = lock.current
      const el = e.target.closest?.('a, button, [role="button"]')
      if (!box) return
      if (!el || el.closest('.visor')) {
        box.style.opacity = '0'
        return
      }
      const r = el.getBoundingClientRect()
      box.style.opacity = '1'
      box.style.transform = `translate(${r.left - 6}px, ${r.top - 6}px)`
      box.style.width = `${r.width + 12}px`
      box.style.height = `${r.height + 12}px`
      box.dataset.t = (el.getAttribute('aria-label') || el.textContent || 'target').trim().replace(/\s+/g, ' ').slice(0, 34)
    }
    const drop = () => lock.current && (lock.current.style.opacity = '0')
    window.addEventListener('keydown', key)
    window.addEventListener('pointerover', aim, { passive: true })
    window.addEventListener('scroll', drop, { passive: true })
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('pointerover', aim)
      window.removeEventListener('scroll', drop)
      document.documentElement.classList.remove('visor-on')
    }
  }, [on])

  // while hunting: say which way the shard is and how strong the signal is
  useEffect(() => {
    if (!spot) return
    let last = ''
    return ticker.add(() => {
      const el = spy.current
      if (!el || !signal.current) return
      const r = el.getBoundingClientRect()
      const off = r.top + r.height / 2 - window.innerHeight / 2
      const seen = Math.abs(off) < window.innerHeight / 2
      const bars = Math.max(1, 5 - Math.floor(Math.abs(off) / window.innerHeight / 1.5))
      const text = `${'▮'.repeat(bars)}${'▯'.repeat(5 - bars)} ${seen ? 'IN SIGHT. Tap the shard.' : off > 0 ? '↓ scroll down' : '↑ scroll up'}`
      if (text !== last) signal.current.textContent = last = text
    })
  }, [spot])

  const hunt = () => {
    const choices = HIDING.map((id) => document.getElementById(id)).filter((el) => {
      if (!el || el === spot) return false
      const r = el.getBoundingClientRect()
      return r.bottom < 0 || r.top > window.innerHeight
    })
    const el = choices[Math.floor(Math.random() * choices.length)]
    if (!el) return
    el.style.setProperty('--sx', `${8 + Math.random() * 74}%`)
    el.style.setProperty('--sy', `${20 + Math.random() * 55}%`)
    setSpot(el)
    setSay('A shard of the other world is hidden here. Follow the signal.')
  }
  const found = () => {
    setSpot(null)
    setFinds((n) => n + 1)
    setSay(`Found! That is ${finds + 1} so far. Go again?`)
  }
  const surprise = () => {
    const ev = events[Math.floor(Math.random() * events.length)]
    setSay(`Taking you to ${ev.name}.`)
    diveToEvent(ev.id)
  }
  const command = (id, line) => () => {
    setSay(line)
    go(id)
  }

  return (
    <div className="visor">
      {!on && !inDive && (
        <button type="button" className="visor__fab mono" onClick={open} data-cursor="Wear">
          <svg viewBox="0 0 40 16" aria-hidden="true"><path d="M2,4H17L15,13H5ZM23,4H38L35,13H25ZM17,6Q20,3 23,6" /></svg>
          <span>Visor</span>
        </button>
      )}
      {on && (
        <>
          <div className="visor__lens" aria-hidden="true">
            <i />
            <span className="visor__c visor__c--tl mono">INVENTUM VISOR</span>
            <span className="visor__c visor__c--tr mono">T-{daysLeft()} DAYS</span>
          </div>
          <div className="visor__lock mono" ref={lock} aria-hidden="true" />
          <div className="visor__dock" role="region" aria-label="Visor commands">
            <p className="visor__say mono" aria-live="polite">{say}</p>
            {spot && <p className="visor__signal mono" ref={signal} />}
            <div className="visor__cmds mono">
              <button type="button" onClick={command('events', 'Pulling up the events.')}>Events</button>
              <button type="button" onClick={command('schedule', 'Opening the timeline.')}>Timeline</button>
              <button type="button" onClick={command('venue', 'Locking on to campus.')}>Venue</button>
              <button type="button" onClick={surprise}>Surprise me</button>
              <button type="button" onClick={hunt}>Find the shard</button>
              <button type="button" onClick={close} className="visor__x">Take off</button>
            </div>
          </div>
        </>
      )}
      {spot && createPortal(<button type="button" ref={spy} className="spyfind" onClick={found} aria-label="Found the shard" />, spot)}
    </div>
  )
}
