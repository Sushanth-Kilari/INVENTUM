# INVENTUM — website launch film

80 seconds, built from real recordings of the INVENTUM website.

| File in `output/` | Size | Use |
| --- | --- | --- |
| `INVENTUM_PROMO_VERTICAL.mp4` | 1080 × 1920, 30 fps | Reels, Shorts, WhatsApp status |
| `INVENTUM_PROMO_LANDSCAPE.mp4` | 1920 × 1080, 30 fps | YouTube, projector, stage screen |
| `INVENTUM_PROMO_PREVIEW.mp4` | 540 × 960 | Quick sharing for review |

All are H.264 (BT.709) with 48 kHz AAC audio, mixed to about -14 LUFS with peaks under -1 dB.

## Before you publish it

1. **The website address.** There is no permanent address yet, so the last frame says *Website launching soon* and has no QR code. When the site is published, set `site.url` in `src/timeline.json` and render again. The address and a QR code then appear by themselves. Use only the permanent address, never a temporary tunnel link, and scan the QR code with a phone before posting.
2. **Placeholders.** The footage shows the site as it is today: "Event · Slot 01", "TBA" and the *Placeholder* tags. Once real events are in `festData.js`, record and render again.
3. **Countdown.** The countdown in the footage ("21 days") is from the day of recording. Record again if you post much later.
4. **Team check.** Show it to the NODES first, as with the site.

## Regenerate

Needs Node, Google Chrome, FFmpeg on the PATH, and Python with `numpy`.

```powershell
npm install
```

In the website folder (one level up), serve the built site and leave it running:

```powershell
npm run build; npx vite preview --port 4173
```

Then, in this folder:

```powershell
node src/capture.mjs
```

```powershell
python src/audio.py
```

```powershell
node src/render.mjs vertical
```

```powershell
node src/render.mjs landscape
```

```powershell
node src/render.mjs preview
```

Only changing text, timing or the address? Skip `capture.mjs`: the recordings in `captures/` are reused.

To check a few moments without a full render:

```powershell
node src/render.mjs vertical --stills=3,13,40,78
```

## Editing

| What | Where |
| --- | --- |
| Words, cut times, captions, address, volume levels, camera moves | `src/timeline.json` |
| What is clicked and scrolled while recording | `src/capture.mjs` |
| Look of the opening, reveal, transitions, phone frame, end card | `src/compose.js` |
| Music and sound effects | `src/audio.py` |

Volume: `audio.music`, `audio.effects`, `audio.taps` in `timeline.json`, then run `audio.py` and render again. The music is at 96 BPM, so cuts at multiples of 0.625 s land on a beat. Moving cuts does not rewrite the score: its sections are set by bar number in `audio.py`.

## Storyboard

| Time | Scene |
| --- | --- |
| 0 – 7.5 s | A signal lights a lattice. *Everything begins with a question.* |
| 7.5 – 15 s | The lattice becomes two rings. *Discover. Imagine. Invent.* The name forms. |
| 15 – 27.5 s | The home page, through a portal |
| 27.5 – 42.5 s | Time Lab, AI core, event dive |
| 42.5 – 55 s | About, three-day timeline, workshops |
| 55 – 67.5 s | The same site on a phone: home, menu, core, schedule |
| 67.5 – 75 s | *Beyond what exists. Into what is possible.* |
| 75 – 80 s | End card |

Left out on purpose: the faculty and student sections (phone numbers and e-mail addresses should not travel on social media) and the film cards.

## How it is made

- **Footage** is the real site in Chrome with GPU rendering. The page clock is stepped one frame at a time, so motion is smooth 30 fps. Clicks, drags and taps are real input events; the rings drawn where they land are added in the edit. The phone footage is Chrome's phone emulation (390 × 844, touch), not a physical handset.
- **The home page in the vertical film** is recorded in a portrait browser window (810 × 1440), so it is the site's own layout rather than a crop.
- **Composition** is a canvas page (`src/compose.js`) rendered frame by frame into FFmpeg. Remotion was not used: it has no renderer for Windows on ARM, which this laptop is.

## Credits and licensing

| Item | Source | Licence |
| --- | --- | --- |
| Music and sound effects | Synthesised from code in `src/audio.py`; no samples or third-party recordings | Original, yours to use |
| Website footage, mark, design | The INVENTUM website | Your project |
| Bricolage Grotesque, Instrument Sans, JetBrains Mono | Fontsource packages | SIL Open Font License 1.1 |
| `playwright-core` (recording) | npm | Apache 2.0 |
| `qrcode-generator` (end card) | npm | MIT |
| FFmpeg (encoding) | ffmpeg.org | Used as a tool, not distributed |

The site's Spider-Man-inspired styling (webs, spider) is original artwork with no official logos. Keep it that way, and keep the site's "not affiliated" note.
