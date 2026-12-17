/**
 * Turns the composition into video.
 *
 *   node src/render.mjs vertical                 the 1080x1920 master
 *   node src/render.mjs landscape                the 1920x1080 master
 *   node src/render.mjs preview                  a small copy of the vertical master
 *   node src/render.mjs vertical --stills=3,12   single frames, to check a moment quickly
 */
import { chromium } from 'playwright-core'
import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CACHE = path.join(os.tmpdir(), 'inventum-promo')
const [what = 'vertical', ...flags] = process.argv.slice(2)
const stills = flags.find((f) => f.startsWith('--stills='))?.slice(9).split(',').map(Number)
const outDir = flags.find((f) => f.startsWith('--out='))?.slice(6) || path.join(ROOT, 'output')
const NAMES = { vertical: 'INVENTUM_PROMO_VERTICAL.mp4', landscape: 'INVENTUM_PROMO_LANDSCAPE.mp4' }
fs.mkdirSync(outDir, { recursive: true })

if (what === 'preview') {
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(ROOT, 'output', NAMES.vertical), '-vf', 'scale=540:960:flags=lanczos', '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', path.join(ROOT, 'output', 'INVENTUM_PROMO_PREVIEW.mp4')], { stdio: 'inherit' })
  process.exit(0)
}
if (!NAMES[what]) throw new Error('say vertical, landscape or preview')

const timeline = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/timeline.json'), 'utf8'))
const desk = what === 'vertical' ? 'tall' : 'land'

// footage frames live in the temp folder; if they have been cleared, unpack them from captures/
const counts = {}
for (const clip of timeline.clips) {
  const fmt = clip.phone ? 'phone' : timeline.camera[desk][clip.shot].source || desk
  const dir = path.join(CACHE, fmt, clip.shot)
  if (!fs.existsSync(path.join(dir, 'f_0000.jpg'))) {
    fs.mkdirSync(dir, { recursive: true })
    execFileSync('ffmpeg', ['-loglevel', 'error', '-i', path.join(ROOT, 'captures', `${fmt}_${clip.shot}.mp4`), '-q:v', '2', '-start_number', '0', path.join(dir, 'f_%04d.jpg')])
  }
  counts[`${fmt}/${clip.shot}`] = fs.readdirSync(dir).filter((f) => f.endsWith('.jpg')).length
}
const events = {}
for (const fmt of [desk, 'phone', 'port']) {
  const file = path.join(ROOT, 'captures', `${fmt}.events.json`)
  events[fmt] = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {}
}

const FILES = {
  '/': ['src/compose.html', 'text/html'],
  '/compose.js': ['src/compose.js', 'text/javascript'],
  '/qrcode.js': ['node_modules/qrcode-generator/dist/qrcode.js', 'text/javascript'],
  '/mark.svg': ['assets/mark.svg', 'image/svg+xml'],
  '/fonts/display.woff2': ['assets/fonts/display.woff2', 'font/woff2'],
  '/fonts/body.woff2': ['assets/fonts/body.woff2', 'font/woff2'],
  '/fonts/mono.woff2': ['assets/fonts/mono.woff2', 'font/woff2'],
}

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
const page = await browser.newPage()
page.on('pageerror', (e) => console.error('page error:', e.message))
page.on('console', (m) => m.type() === 'error' && console.error('page:', m.text()))
await page.route('http://promo.local/**', (route) => {
  const url = new URL(route.request().url())
  if (url.pathname === '/config.json') return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ timeline, counts, events }) })
  if (url.pathname.startsWith('/frames/')) {
    const file = path.join(CACHE, url.pathname.slice(8))
    return fs.existsSync(file) ? route.fulfill({ contentType: 'image/jpeg', path: file }) : route.fulfill({ status: 404 })
  }
  const hit = FILES[url.pathname]
  return hit ? route.fulfill({ contentType: hit[1], path: path.join(ROOT, hit[0]) }) : route.fulfill({ status: 404 })
})
await page.goto(`http://promo.local/?fmt=${what}`)
await page.evaluate(() => window.ready)

const grab = (t) => page.evaluate(async (s) => {
  await window.render(s)
  return document.getElementById('c').toDataURL('image/jpeg', 0.95).slice(23)
}, t)

if (stills) {
  for (const t of stills) fs.writeFileSync(path.join(outDir, `${what}_${t.toFixed(2)}.jpg`), Buffer.from(await grab(t), 'base64'))
  await browser.close()
  process.exit(0)
}

const audio = path.join(ROOT, 'assets/soundtrack.wav')
if (!fs.existsSync(audio)) execFileSync('python', [path.join(ROOT, 'src/audio.py')], { stdio: 'inherit' })
const target = path.join(outDir, NAMES[what])
const total = Math.round(timeline.duration * timeline.fps)
const ffmpeg = spawn('ffmpeg', [
  '-y', '-loglevel', 'error',
  '-f', 'image2pipe', '-framerate', String(timeline.fps), '-c:v', 'mjpeg', '-i', '-',
  '-i', audio,
  '-vf', 'scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
  '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-profile:v', 'high', '-g', '60',
  '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-t', String(timeline.duration), target,
], { stdio: ['pipe', 'inherit', 'inherit'] })

const started = Date.now()
for (let i = 0; i < total; i++) {
  if (!ffmpeg.stdin.write(Buffer.from(await grab(i / timeline.fps), 'base64'))) await once(ffmpeg.stdin, 'drain')
  if (i % 300 === 299) console.log(`${what}: ${i + 1}/${total} frames, ${Math.round((Date.now() - started) / 1000)}s`)
}
ffmpeg.stdin.end()
const [code] = await once(ffmpeg, 'close')
await browser.close()
if (code) throw new Error(`ffmpeg failed (${code})`)
console.log(`wrote ${target}`)
