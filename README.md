# INVENTUM — CSE (AI & ML), ANITS

An immersive, scroll-driven fest site. One WebGL neural network and one red "signal" thread run through the whole page.

```
npm install
npm run dev        # http://localhost:5173
npm run build      # production build → dist/
npm run preview    # serve the production build
```

## Working together

- All fest content (events, team, FAQ, registration forms) lives in `src/config/festData.js`. Most updates only touch that file.
- Registration form links go in `registrationForms` in that file (leave `url: null` to show TBA).
- Work on a branch, not on `main`: `git checkout -b your-name/what-you-change`, push it, and open a pull request.
- Pull before you start (`git pull`) so you are never editing an old copy.
- Run `npm run build` before you push; it must finish without errors.
- Never commit `.env*` files or the `.vercel` folder. They are already ignored.
- The live site is on Vercel (`inventum-anits.vercel.app`). Only deploy when the team lead says so.

## Put the real information in ONE file: `src/config/festData.js`

Everything that is not yet official is `null` and shows as "To be announced". Search the file for `TODO(official)`.

| What | Where in `festData.js` |
|---|---|
| Fest date → **enables the countdown** | `fest.startsAt` (ISO, e.g. `'2027-02-20T09:00:00+05:30'`) and `fest.dateLabel` |
| Contact email / phone / Instagram | `fest.contact` |
| Logo | `fest.logo` (drop the file in `/public`) |
| Events (name, rules, prize, fee, team size, coordinator, **registration link**) | `events[]` — replace each placeholder slot, set `placeholder: false` |
| Event categories | `categories[]` |
| Schedule | `schedule[]` (link a slot to an event with `eventId`) |
| Workshops / talks / speakers | `experiences[]` |
| Faculty & student coordinators | `team.faculty`, `team.students` |
| Gallery photos | `gallery[].src` (put images in `/public/gallery/`) |
| Sponsors + logos | `sponsors[]` |
| Venue directions / contact | `venue` |

Adding an event to the 3D "Neural Index" graph needs no other change: it is laid out automatically from `categories` + `events`.

## Structure

- `src/three/NeuralScene.js` — the WebGL layer (shaders, camera rig). Knows nothing about content.
- `src/three/NeuralCanvas.jsx` — lazy-loaded wrapper + accessible hotspots on real network nodes.
- `src/lib/store.js` — shared scroll/pointer state and the single `requestAnimationFrame` loop.
- `src/components/*` — one file per chapter.
- `src/styles/global.css` — design tokens (graphite / off-white / signal red / steel) and all styles.

## Performance & accessibility notes

- Three.js is a separate lazy chunk; HTML and type paint first.
- Particle count, DPR cap and frame rate adapt to device capability; low-memory devices and `prefers-reduced-motion` render on demand only.
- WebGL failure falls back to a static generated poster. Sound is off by default and never autoplays.
- Keyboard: skip link, focus-visible rings, all graph nodes and the event dialog (focus trap, Esc) are keyboard operable.

## New in this version

- **The Dive** (`src/components/Dive.jsx`, `src/lib/dive.js`): tapping a category in the Neural Index flies the camera into that cluster; native scrolling then moves event by event. Event nodes are laid out in 3D from `categories` + `events` automatically.
- **My pass** (top bar): students tick events, get a personal list and a shareable PNG card. Stored only in their browser.
- **The hunt** (`Hunt.jsx`, `hunt` in `festData.js`): a quiet word hunt — words sit in each chapter's headings/copy, clues are listed in the footer. Answers are checked in the browser, so give rewards in person.
- **Team** is fully flexible: groups → sections → members, with photos from `/public/team/`. Regroup by year, girls/boys teams, event teams, anything.
- **Event organisers**: every event has `studentCoordinators[]` and `facultyCoordinator`.
- Credit line (`fest.builtBy`) shows in the hero and footer.

## Theme and motion (current)

- **Thor palette** — storm navy, lightning blue, Odinforce yellow, Asgard gold. Colours live in the `:root` tokens in `src/styles/global.css` (plus `COLORS` in `src/three/NeuralScene.js`, `src/lib/passCard.js`).
- **Hero** — lightning-lit title, gold/blue tagline, steel and gold buttons.
- **Neural Index** — drawn as Heimdall's observatory. Tapping a category or an event node flies into it (`src/components/Warp.jsx`, `src/lib/warp.js`): wind-up, streaks, iris, then the card settles in. Reduced-motion visitors get a plain scroll.
- **Half Thor, half Loki** — Loki adds emerald (`--loki`, `#2fe093`) beside Thor's blue and yellow; gold is shared. The network pulse starts blue and turns emerald across the layers, the title and primary button run blue to emerald, and every other Neural Index cluster (and its flight and card) belongs to Loki. Colours and playful copy only, no logos.
- **One Avenger per section** — set in `src/config/avengers.js` (badge text) and `global.css` (`--av` colour by section id). The hero is Thor and Loki; Origin is Black Panther, the Index Spider-Man, the Dive Ant-Man, Schedule Doctor Strange, Experiences Hulk, Team Captain America, Gallery Black Widow, Sponsors Iron Man, Venue Hawkeye. Colours and playful lines only.
- **People sections** — Faculty (`#team`, "Our guides.") and Students (`#students`, "Meet the nodes.") are two separate sections, both driven by `team` in `src/config/festData.js` (name, role, title, qualification, phone, email, photo in `public/team/`, optional `marvel` shown in brackets). Adding a section means updating `chapters` in festData and the `K_*` arrays and `chapters_n` in `src/three/NeuralScene.js`.
- **Lite mode** — `src/lib/lite.js`. A top-bar button (also `?lite=1`, and automatic on data-saver / low-memory phones) that removes the live 3D scene, the warp flythrough, the custom cursor, blur and animations, and keeps the still poster. Choice is saved in localStorage (`inventum-lite`).
- **Sponsor pitch** — the Partners section (`src/components/Sponsors.jsx`) has a facts strip, four 'ways to partner' cards, a live brand preview, partner slots and a CTA. Copy lives in `sponsorship` in festData.js (numbers null until confirmed). The CTA stays disabled until `fest.contact.email` is set; `sponsorship.deckUrl` adds a brochure button.
