// Rasterise the SVG mark into the PNG icons the manifest needs.
import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
const svg = readFileSync('public/favicon.svg', 'utf8')
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome' })
for (const [file, size] of [['public/icon-512.png', 512], ['public/apple-touch-icon.png', 180], ['public/icon-192.png', 192]]) {
  const p = await b.newPage({ viewport: { width: size, height: size } })
  // full-bleed ink square (platforms apply their own mask), mark fills the tile; the disc sits inside the maskable safe zone
  await p.setContent(`<body style="margin:0;background:#0a1a33;display:grid;place-items:center;height:100vh">
    <div style="width:${Math.round(size * 1)}px;height:${Math.round(size * 1)}px">${svg.replace('<svg', '<svg width="100%" height="100%"')}</div></body>`)
  await p.screenshot({ path: file })
  await p.close()
}
await b.close()
