import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { witchTint } from './src/lib/hue.js'

// Scarlet Witch theme, made at build time: after every rule that holds a colour comes a twin with the colours turned red,
// scoped to html[data-theme="witch"]. The twin has the same weight as the original, so the cascade behaves exactly as before.
const witchCss = () => ({
  postcssPlugin: 'witch-theme',
  Once(root) {
    const P = 'html[data-theme="witch"]'
    const prefix = (sel) => {
      sel = sel.trim()
      if (sel.startsWith(':root')) return sel.replace(':root', `:root[data-theme="witch"]`)
      if (/^html(?![\w-])/.test(sel)) return sel.replace(/^html/, P)
      return `:where(${P}) ${sel}`
    }
    const keyed = new Map()
    root.walkAtRules(/keyframes$/, (at) => {
      let changed = false
      at.walkDecls((d) => { if (witchTint(d.value) !== d.value) changed = true })
      if (!changed) return
      const twin = at.clone({ params: `${at.params}-witch` })
      twin.walkDecls((d) => { d.value = witchTint(d.value) })
      at.after(twin)
      keyed.set(at.params, `${at.params}-witch`)
    })
    const rules = []
    root.walkRules((r) => {
      if (r.parent?.type === 'atrule' && /keyframes$/.test(r.parent.name)) return
      if (r.selector.includes('data-theme')) return
      rules.push(r)
    })
    for (const rule of rules) {
      const twins = []
      rule.each((n) => {
        if (n.type !== 'decl') return
        let value = witchTint(n.value)
        if (/^animation(-name)?$/.test(n.prop)) for (const [from, to] of keyed) value = value.replace(new RegExp(`(^|[\\s,])${from}(?![\\w-])`, 'g'), `$1${to}`)
        if (value !== n.value) twins.push(n.clone({ value }))
      })
      if (!twins.length) continue
      const twin = rule.clone({ selector: rule.selectors.map(prefix).join(', ') })
      twin.removeAll()
      twins.forEach((d) => twin.append(d))
      rule.after(twin)
    }
  },
})
witchCss.postcss = true

// The public address, for link previews. Vercel provides it by itself; elsewhere set SITE_URL before building.
const site = (process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '')).replace(/\/$/, '')
const siteUrl = { name: 'site-url', transformIndexHtml: (html) => html.replaceAll('__SITE__', site) }

export default defineConfig({
  plugins: [react(), siteUrl],
  css: { postcss: { plugins: [witchCss()] } },
  build: {
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three')) return 'three'
          if (id.includes('node_modules/gsap')) return 'gsap'
        },
      },
    },
  },
})
