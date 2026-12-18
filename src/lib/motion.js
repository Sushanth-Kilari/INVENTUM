/**
 * Demo link: `?motion=1` runs the effects even when the computer has animations switched off
 * (common on college machines), and turns Lite off. `?motion=0` goes back. It lasts for this tab only,
 * and anyone who opens the normal address keeps their own setting.
 *
 * Must be imported before anything else: the rest of the site asks about reduced motion as it loads.
 */
const KEY = 'inventum-motion'
const QUERY = 'prefers-reduced-motion'

function wanted() {
  try {
    const q = new URLSearchParams(window.location.search).get('motion')
    if (q === '1') {
      sessionStorage.setItem(KEY, '1')
      localStorage.setItem('inventum-lite', '0')
    }
    if (q === '0') sessionStorage.removeItem(KEY)
    return q === '1' || (q !== '0' && sessionStorage.getItem(KEY) === '1')
  } catch {
    return new URLSearchParams(window.location.search).get('motion') === '1'
  }
}

/** Removes the stylesheet's "hold still" blocks. */
function dropStillRules() {
  for (const sheet of document.styleSheets) {
    let rules
    try {
      rules = sheet.cssRules
    } catch {
      continue // another site's stylesheet (fonts): not ours to read
    }
    for (let i = rules.length - 1; i >= 0; i--) {
      if (rules[i].media?.mediaText.includes(QUERY)) sheet.deleteRule(i)
    }
  }
}

if (typeof window !== 'undefined' && wanted()) {
  const real = window.matchMedia.bind(window)
  // "not all" never matches, so every reduced-motion question answers no
  window.matchMedia = (q) => real(q.includes(QUERY) ? 'not all' : q)
  dropStillRules()
  window.addEventListener('load', dropStillRules)
}
