// Doom green -> Scarlet Witch red. Pure functions, shared by the build (to write the red stylesheet) and the browser (canvas + WebGL).
// Greens and teals turn scarlet and magenta; golds, oranges, whites and greys stay as they are.

function toHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  const d = max - min
  if (!d) return [0, 0, l]
  const s = d / (1 - Math.abs(2 * l - 1))
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  h = (h * 60 + 360) % 360
  return [h, s, l]
}

function fromHsl(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = l - c / 2
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)]
}

/** [r,g,b] 0-255 in, [r,g,b] out */
export function witchRgb(r, g, b) {
  let [h, s, l] = toHsl(r, g, b)
  if (s < 0.04 || h < 75 || h > 200) return [r, g, b]
  h = (28 - (h - 75) * 0.4533 + 360) % 360 // lime -> amber, green -> scarlet, aqua -> magenta
  s = Math.min(1, s * 1.08)
  return fromHsl(h, s, l)
}

const HEX = /#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![0-9a-zA-Z])/g
const FN = /rgba?\(\s*(\d{1,3}(?:\.\d+)?)\s*[, ]\s*(\d{1,3}(?:\.\d+)?)\s*[, ]\s*(\d{1,3}(?:\.\d+)?)\s*(?:[,/]\s*([\d.]+%?)\s*)?\)/g
const h2 = (n) => n.toString(16).padStart(2, '0')

/** every colour found inside a CSS / canvas colour string, recoloured */
export function witchTint(str) {
  if (typeof str !== 'string' || (!str.includes('#') && !str.includes('rgb'))) return str
  return str
    .replace(HEX, (all, hex) => {
      let v = hex
      if (v.length <= 4) v = [...v].map((c) => c + c).join('')
      const [r, g, b] = witchRgb(parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16))
      return `#${h2(r)}${h2(g)}${h2(b)}${v.slice(6)}`
    })
    .replace(FN, (all, r, g, b, a) => {
      const [nr, ng, nb] = witchRgb(+r, +g, +b)
      return a === undefined ? `rgb(${nr},${ng},${nb})` : `rgba(${nr},${ng},${nb},${a})`
    })
}
