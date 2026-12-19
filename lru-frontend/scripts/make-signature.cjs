/**
 * Generates the footer signature paths (src/interface/footer/signaturePaths.ts)
 * from a font file. Usage: node scripts/make-signature.cjs <font> "<text>" <output>
 * Requires opentype.js, which is not a project dependency; install it only to run this.
 */
const [, , fontPath, text, out] = process.argv
const opentype = require('opentype.js')
const fs = require('fs')
const font = opentype.loadSync(fontPath)
const SIZE = 100
/**
 * Lays the glyphs out left to right at SIZE px, applying advance widths and kerning,
 * and keeps one path per glyph that has an outline (spaces have none).
 */
const glyphs = font.stringToGlyphs(text)
let x = 0
const raw = []
glyphs.forEach((g, i) => {
  const p = g.getPath(x, SIZE, SIZE)
  if (p.commands.length) raw.push(p)
  x += g.advanceWidth * SIZE / font.unitsPerEm
  if (glyphs[i + 1]) x += font.getKerningValue(g, glyphs[i + 1]) * SIZE / font.unitsPerEm
})
/**
 * Bounding box of all glyphs, used to shift the paths to start at the origin plus padding.
 */
let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
for (const p of raw) { const b = p.getBoundingBox(); minX = Math.min(minX, b.x1); minY = Math.min(minY, b.y1); maxX = Math.max(maxX, b.x2); maxY = Math.max(maxY, b.y2) }
const pad = 4
const dx = pad - minX, dy = pad - minY
const paths = raw.map(p => { p.commands.forEach(c => { for (const k of ['x', 'x1', 'x2']) if (k in c) c[k] += dx; for (const k of ['y', 'y1', 'y2']) if (k in c) c[k] += dy }); return p.toPathData(2) })
/**
 * Final size of the SVG viewBox, written to the output together with the paths.
 */
const w = Math.ceil(maxX - minX + pad * 2), h = Math.ceil(maxY - minY + pad * 2)
fs.writeFileSync(out, `"${text}".
     ${w}
     ${h}
     ${JSON.stringify(paths, null, 8).replace(/\n\]$/, '\n    ')}
`)
console.log(w, h, paths.length)
