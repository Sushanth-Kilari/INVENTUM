/** Ask the warp overlay to play: `onPeak` runs when the screen is fully covered, so the jump is hidden. */
export function travel(detail) {
  window.dispatchEvent(new CustomEvent('inventum:warp', { detail }))
}
