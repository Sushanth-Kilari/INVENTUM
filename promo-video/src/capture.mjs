/**
 * Records real footage of the running website, one frame at a time.
 *
 * The page's clock is faked and every CSS animation is stepped by hand, so each frame is exactly 1/30 s after the
 * last one however long the screenshot takes. That gives smooth, sharp 30 fps footage with the real WebGL scene.
 *
 *   node src/capture.mjs                 all shots, all three screen shapes
 *   node src/capture.mjs land            one screen shape (land | tall | phone)
 *   node src/capture.mjs land hero core  only some shots
 */
import { chromium } from 'playwright-core'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const CACHE = path.join(os.tmpdir(), 'inventum-promo')
const SITE = process.env.SITE || 'http://localhost:4173/' // `npm run preview` of the built site
const FPS = 30

const FORMATS = {
  land: { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 },
  tall: { viewport: { width: 1280, height: 960 }, deviceScaleFactor: 1.75 },
  port: { viewport: { width: 810, height: 1440 }, deviceScaleFactor: 1.5 }, // the home page in a portrait window, for the vertical cut
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
}

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const lerp = (a, b, t) => a + (b - a) * t
const clamp = (t) => Math.min(1, Math.max(0, t))
/** progress of time s through the window [a, b], eased */
const seg = (s, a, b) => ease(clamp((s - a) / (b - a)))

async function open(browser, fmt) {
  const ctx = await browser.newContext({ ...FORMATS[fmt], colorScheme: 'dark' })
  const page = await ctx.newPage()
  const cdp = await ctx.newCDPSession(page)
  await cdp.send('Animation.enable')
  await cdp.send('Animation.setPlaybackRate', { playbackRate: 0 })
  await page.clock.install()
  await page.goto(`${SITE}?lite=0`, { waitUntil: 'load' })
  await page.addStyleTag({ content: 'html{scroll-behavior:auto!important}' })
  // give the 3D chunk real time to arrive while hardly moving the page's clock, so the opening is still ahead of us
  for (let i = 0; i < 40; i++) {
    await page.clock.runFor(8)
    await new Promise((r) => setTimeout(r, 150))
    if (await page.evaluate(() => document.querySelector('.app')?.classList.contains('gl-ready'))) break
  }
  await page.evaluate(() => document.fonts.ready.then(() => true))
  return page
}

let carry = 0
async function tick(page, ms = 1000 / FPS) {
  carry += ms
  const whole = Math.floor(carry)
  carry -= whole
  await page.clock.runFor(whole)
  await page.evaluate((d) => {
    for (const a of document.getAnimations()) {
      if (!a.__seen) {
        a.__seen = true
        a.pause()
        a.currentTime = 0
      } else a.currentTime = Number(a.currentTime || 0) + d
    }
  }, ms)
}
async function settle(page, seconds) {
  for (let i = 0; i < seconds * 15; i++) await tick(page, 1000 / 15)
}

const topOf = (page, sel) => page.evaluate((s) => Math.round(document.querySelector(s).getBoundingClientRect().top + scrollY), sel)
const scrollTo = (page, y) => page.evaluate((v) => window.scrollTo(0, v), Math.round(y))
const boxOf = (page, sel) => page.evaluate((s) => {
  const r = document.querySelector(s).getBoundingClientRect()
  return { x: r.left, y: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 }
}, sel)

/* ───────── shots ─────────
 * Each shot: seconds, an optional `set` that gets the page ready, and `at(s)` called before every frame.
 * `log` notes the moment of a real click or tap, so the soundtrack and the tap rings can line up with it.
 */
const DESKTOP = {
  hero: {
    seconds: 13,
    fresh: true,
    async at({ page, s, once, log, size }) {
      const { width: w, height: h } = size
      if (s < 5.6) await page.mouse.move(lerp(w * 0.12, w * 0.86, seg(s, 0.8, 5.4)), lerp(h * 0.82, h * 0.3, seg(s, 0.8, 5.4)))
      else await page.mouse.move(lerp(w * 0.86, w * 0.56, seg(s, 5.6, 7)), lerp(h * 0.3, h * 0.2, seg(s, 5.6, 7)))
      await once('click', s >= 7.2, async () => {
        await page.mouse.click(w * 0.56, h * 0.2)
        log('click', w * 0.56, h * 0.2)
      })
      if (s > 9.2) {
        const b = await boxOf(page, '.hero a[href="#events"]')
        await page.mouse.move(lerp(w * 0.56, b.cx, seg(s, 9.2, 10.6)), lerp(h * 0.2, b.cy, seg(s, 9.2, 10.6)))
      }
    },
  },
  lab: {
    seconds: 6,
    async set({ page }) {
      await scrollTo(page, (await topOf(page, '.lab__holo')) - 76)
      await page.mouse.move(20, 300)
      await settle(page, 2)
    },
    async at({ page, s, once, log }) {
      const holo = await boxOf(page, '.lab__holo')
      await once('twist', s >= 0.6, async () => {
        const b = await boxOf(page, '.lab__twist button:nth-of-type(2)')
        await page.mouse.click(b.cx, b.cy)
        log('click', b.cx, b.cy)
      })
      await once('down', s >= 1.5, async () => {
        await page.mouse.move(holo.x + holo.w * 0.72, holo.y + holo.h * 0.3)
        await page.mouse.down()
      })
      if (s >= 1.5 && s < 3) await page.mouse.move(holo.x + holo.w * lerp(0.72, 0.24, seg(s, 1.5, 3)), holo.y + holo.h * 0.3)
      await once('up', s >= 3, () => page.mouse.up())
      await once('run', s >= 3.4, async () => {
        const b = await page.evaluate(() => {
          const r = [...document.querySelectorAll('.lab__actions button')].find((x) => /run the model/i.test(x.textContent)).getBoundingClientRect()
          return { cx: r.left + r.width / 2, cy: r.top + r.height / 2 }
        })
        await page.mouse.click(b.cx, b.cy)
        log('click', b.cx, b.cy)
      })
      if (s > 3.8) await page.mouse.move(holo.x + holo.w * 0.9, holo.y + holo.h * 0.9)
    },
  },
  core: {
    seconds: 7,
    async set({ page }) {
      await scrollTo(page, (await topOf(page, '.ncore')) - 84)
      await page.mouse.move(20, 300)
      await settle(page, 2.5)
    },
    async at({ page, s, once, log }) {
      const st = await boxOf(page, '.ncore__stage')
      const x0 = st.x + st.w * 0.3
      const y0 = st.y + st.h * 0.47
      if (s < 0.6) await page.mouse.move(x0, y0)
      await once('down', s >= 0.6, () => page.mouse.down())
      if (s >= 0.6 && s < 1.9) await page.mouse.move(lerp(x0, st.x + st.w * 0.72, seg(s, 0.6, 1.9)), y0)
      await once('up', s >= 1.9, () => page.mouse.up())
      const tap = async (id) => {
        const b = await boxOf(page, `.ncore__node[data-cat=${id}]`)
        await page.mouse.click(b.cx, b.cy)
        log('click', b.cx, b.cy)
      }
      await once('code', s >= 3, () => tap('code'))
      await once('ml', s >= 5, () => tap('ml'))
      if (s > 3.2 && s < 4.8) await page.mouse.move(st.x + st.w * 0.82, st.y + st.h * 0.8)
    },
  },
  dive: {
    seconds: 5,
    async set({ page }) {
      await page.mouse.move(20, 200)
      await scrollTo(page, await topOf(page, '#dive'))
      await settle(page, 2.5)
    },
    async at({ page, s }) {
      const y = await page.evaluate(() => {
        const d = document.getElementById('dive')
        return { top: d.getBoundingClientRect().top + scrollY, track: d.offsetHeight - innerHeight }
      })
      await scrollTo(page, y.top + y.track * 0.42 * clamp((s - 0.3) / 4.7))
    },
  },
  about: {
    seconds: 5,
    async set({ page }) {
      await scrollTo(page, (await topOf(page, '#about')) - 20)
      await settle(page, 1.5)
      this.from = await page.evaluate(() => scrollY)
    },
    async at({ page, s }) {
      await scrollTo(page, this.from + seg(s, 0.3, 4.6) * 560)
    },
  },
  schedule: {
    seconds: 6,
    async set({ page }) {
      await scrollTo(page, (await topOf(page, '#schedule')) - 10)
      await settle(page, 1.5)
      this.from = await page.evaluate(() => scrollY)
      this.to = (await topOf(page, '.tree')) - 110
    },
    async at({ page, s, once, log }) {
      await scrollTo(page, lerp(this.from, this.to, seg(s, 1.4, 2.8)))
      await once('branch', s >= 3.6, async () => {
        const p = await page.evaluate(() => {
          const t = document.querySelectorAll('.tree__b')[1].querySelector('.tree__day').getBoundingClientRect()
          return { cx: t.left + t.width / 2, cy: t.top + t.height / 2 }
        })
        await page.mouse.move(p.cx, p.cy)
        await page.mouse.click(p.cx, p.cy)
        log('click', p.cx, p.cy)
      })
    },
  },
  work: {
    seconds: 4,
    async set({ page }) {
      await page.mouse.move(20, 200)
      await scrollTo(page, (await topOf(page, '#experiences')) - 10)
      await settle(page, 2)
      this.from = await page.evaluate(() => scrollY)
    },
    async at({ page, s }) {
      await scrollTo(page, this.from + seg(s, 0.2, 1.8) * 330)
      const n = s < 2.2 ? null : s < 3.1 ? 2 : 3
      if (n) {
        const b = await boxOf(page, `.acd__p:nth-child(${n})`)
        await page.mouse.move(b.cx, b.cy)
      }
    },
  },
}

const tapOn = async (page, log, sel) => {
  const b = await boxOf(page, sel)
  log('tap', b.cx, b.cy)
  await page.touchscreen.tap(b.cx, b.cy)
}
const PHONE = {
  m_hero: {
    seconds: 4,
    fresh: true,
    async at({ page, s, once, log, size }) {
      await once('tap', s >= 2.4, async () => {
        log('tap', size.width * 0.72, size.height * 0.17)
        await page.touchscreen.tap(size.width * 0.72, size.height * 0.17)
      })
    },
  },
  m_menu: {
    seconds: 3.5,
    async set({ page }) {
      await scrollTo(page, 0)
      await settle(page, 1)
    },
    async at({ page, s, once, log }) {
      await once('open', s >= 0.6, () => tapOn(page, log, '[aria-controls="chapter-menu"]'))
      await once('go', s >= 2.6, () => tapOn(page, log, '#chapter-menu a[href="#events"]'))
    },
  },
  m_core: {
    seconds: 5,
    async set({ page }) {
      await scrollTo(page, (await topOf(page, '.ncore')) - 70)
      await settle(page, 2.5)
    },
    async at({ page, s, once, log }) {
      await once('ai', s >= 0.7, () => tapOn(page, log, '.ncore__node[data-cat=ai]'))
      await once('ev', s >= 2.7, () => tapOn(page, log, '.ncore__ev[data-ev]'))
    },
  },
  m_sched: {
    seconds: 4,
    async set({ page }) {
      await scrollTo(page, (await topOf(page, '#schedule')) - 20)
      await settle(page, 1.5)
      this.from = await page.evaluate(() => scrollY)
    },
    async at({ page, s }) {
      await scrollTo(page, this.from + seg(s, 0.5, 3.8) * 620)
    },
  },
}

async function record(browser, fmt, names) {
  const shots = fmt === 'phone' ? PHONE : fmt === 'port' ? { hero: DESKTOP.hero } : DESKTOP
  const logFile = path.join(ROOT, 'captures', `${fmt}.events.json`)
  const events = fs.existsSync(logFile) ? JSON.parse(fs.readFileSync(logFile)) : {}
  let page = null
  for (const [name, shot] of Object.entries(shots)) {
    if (names.length && !names.includes(name)) continue
    if (!page || shot.fresh) {
      await page?.context().close()
      page = await open(browser, fmt)
    }
    const started = Date.now()
    const dir = path.join(CACHE, fmt, name)
    fs.rmSync(dir, { recursive: true, force: true })
    fs.mkdirSync(dir, { recursive: true })
    await shot.set?.({ page })
    const done = new Set()
    const list = (events[name] = [])
    const size = FORMATS[fmt].viewport
    const frames = Math.round(shot.seconds * FPS)
    for (let i = 0; i < frames; i++) {
      const s = i / FPS
      const once = async (key, when, fn) => {
        if (when && !done.has(key)) {
          done.add(key)
          await fn()
        }
      }
      const log = (type, x, y) => list.push({ t: +s.toFixed(3), type, x: x / size.width, y: y / size.height })
      await shot.at({ page, s, once, log, size })
      await tick(page)
      await page.screenshot({ type: 'jpeg', quality: 92, path: path.join(dir, `f_${String(i).padStart(4, '0')}.jpg`) })
    }
    // keep a watchable, high quality copy of the footage beside the project
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir, 'f_%04d.jpg'), '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-preset', 'fast', '-crf', '16', '-pix_fmt', 'yuv420p', path.join(ROOT, 'captures', `${fmt}_${name}.mp4`)])
    fs.writeFileSync(logFile, JSON.stringify(events, null, 1))
    console.log(`${fmt}/${name}: ${frames} frames in ${Math.round((Date.now() - started) / 1000)}s`)
  }
  await page?.context().close()
}

const args = process.argv.slice(2)
const fmts = args.filter((a) => a in FORMATS)
const names = args.filter((a) => !(a in FORMATS))
fs.mkdirSync(path.join(ROOT, 'captures'), { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'] })
for (const fmt of fmts.length ? fmts : Object.keys(FORMATS)) await record(browser, fmt, names)
await browser.close()
