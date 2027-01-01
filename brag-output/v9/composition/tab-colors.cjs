// Color the native Chromium controls to match the plum page in D, E and J.
// The source is the private 3× window captured by capture-tabs.sh.
const { execFileSync } = require('node:child_process')
const [, , source, dest] = process.argv
const rgb = execFileSync('magick', [source, '-depth', '8', 'rgb:-'], {maxBuffer:2 ** 21})
if (rgb.length !== 4096 * 126 * 3) throw Error('Unexpected Chromium tab strip size')

// The rail and selected-tab colors also fill the moving gaps in tab_rail().
const stops = [
  [0,   0x000000],
  [32,  0x22171d], // rail, the film's BLACK
  [60,  0x453139], // active tab, tab menu and lower edge
  [199, 0xe2cfd4],
  [227, 0xffeff1],
  [255, 0xffffff],
]
const ramp = Array.from({length:256}, (_, value) => {
  const j = Math.max(1, stops.findIndex(([v]) => v >= value))
  const [a, start] = stops[j - 1], [b, end] = stops[j]
  const t = (value - a) / (b - a)
  return [16, 8, 0].map(shift =>
    ((start >> shift) & 255) * (1 - t) + ((end >> shift) & 255) * t)
})
for (let i = 0; i < rgb.length; i += 3) {
  const r = rgb[i], g = rgb[i+1], b = rgb[i+2]
  // Feather the neutral range at antialiased edges. Keep colored favicons intact.
  const range = Math.max(r, g, b) - Math.min(r, g, b)
  if (range >= 20) continue
  const mix = Math.min(1, (20 - range) / 18)
  for (let c = 0; c < 3; c++) {
    rgb[i+c] = Math.round(rgb[i+c] * (1-mix) + ramp[g][c] * mix)
  }
}
execFileSync('magick', ['-size', '4096x126', '-depth', '8', 'rgb:-', '-strip', 'PNG24:' + dest], {input:rgb})
