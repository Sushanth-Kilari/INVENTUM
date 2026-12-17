# Deploying INVENTUM

INVENTUM is a **static site**: `npm run build` produces the `dist/` folder, and that folder is all a host needs to serve. There is no server code and no database, so 1,000 people at once is a job for a CDN, not for your code. The only thing that can lag is the visitor's own phone or laptop drawing the 3D scene (see "Client-side smoothness").

## Launch steps (checked 16 December 2026)

The site is a showcase: **no backend and no payments**. The registration form is visual only and its button stays off.
Leave `registration.endpoint` as `null` in `src/config/festData.js`. Payments belong to the finance department.

```powershell
cd "C:\Users\kilar\OneDrive\Desktop\INVENTUM"
```

```powershell
npx vercel login
```

```powershell
npx vercel --prod
```

Answer the questions: set up and deploy **yes**, link to existing project **no**, project name in **small letters**
(for example `inventum-anits`), directory `./`, change settings **no**. Share the `Production` / `Aliased` address it prints.
Run the last command again after any change.

## Why Render "lags"

- A Render **Web Service** on the free plan sleeps after ~15 minutes of no traffic. The next visitor waits 30–60 s for it to wake up. That is the lag.
- Fix: do not run a server at all. Host `dist/` as a **static site** (below). Static hosts have no sleep and serve from a CDN.
- Never run `vite dev` or `vite preview` in production.

## Where to host (best first)

| Host | Plan | Why |
|---|---|---|
| **Cloudflare Pages** | free | Unlimited bandwidth, global CDN, no sleep. Best for a spike of visitors. Reads `public/_headers`. |
| **Vercel** | Hobby (free) | Very fast, simplest. Reads `vercel.json`. Free plan is for non-commercial use; a college fest is fine, but sponsor-funded sites are a grey area. |
| **Netlify** | free | Same idea, reads `public/_headers`. |
| **Render Static Site** | free | Works (publish directory `dist`), but not a Web Service. |

Settings for any of them:

- Build command: `npm run build`
- Output / publish directory: `dist`
- Node version: 20 or newer

## Pre-launch checklist

1. `npm run build`, then `npm run preview` and open it on your phone over Wi-Fi (the printed Network URL).
2. Chrome DevTools, Lighthouse, mobile, "Performance". Aim for 80+ and no layout shift.
3. Test on one **cheap Android phone**. If the 3D scene is choppy there, tap **Lite** in the top bar (still background, no flythrough, no blur). Lite switches on by itself for data-saver and 2 GB-or-less phones, and you can share a link ending in `?lite=1` to force it (`?lite=0` forces it off).
4. Registration and anything with a form: use **Google Forms** links. Google absorbs the traffic, and you need no backend.
5. Add the event details and registration forms, then work through `TEAM-CHECKLIST.md`. The WhatsApp share preview (`public/og.png`) fills in its address by itself on Vercel; on another host, set `SITE_URL=https://your-address` before building.
6. Don't load-test the live Vercel or Netlify site with a script. It is against their terms and a CDN doesn't need it.

## What is already done for speed

- 3D scene (three.js) loads **lazily** after the page appears. The first paint doesn't wait for it.
- Code is split: app ~92 kB, animation library ~44 kB, three ~134 kB (all gzip).
- Fonts are self-hosted and subset; team photos are ~30–60 kB each and `loading="lazy"`.
- Phones get a lighter 3D tier automatically; reduced-motion users get an on-demand render.
- `vercel.json` and `public/_headers` make browsers cache scripts, fonts and photos for a year (files are fingerprinted), so repeat visits and the 1,000th visitor cost the server almost nothing.

## Client-side smoothness (where lag really comes from)

- Keep new photos small: about 400×480 JPG, under 60 kB. Compress before adding.
- Add gallery photos as `.webp` or `.jpg`, around 1200 px wide, under 200 kB each.
- Avoid auto-playing video; embed YouTube links instead.
