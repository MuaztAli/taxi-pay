// Screenshot every surface at 1440 / 1280 / 390 / 360 and report horizontal
// overflow and console errors. Usage: node e2e/shots.mjs [baseUrl] [outDir] [filter]
// Needs a running server (npm run preview) and system Chrome.
import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

const base = process.argv[2] ?? 'http://localhost:4173'
const out = process.argv[3] ?? 'e2e/screenshots'
const filter = process.argv[4] ?? ''
mkdirSync(out, { recursive: true })

const WIDTHS = [[1440, 900], [1280, 800], [390, 844], [360, 740]]
const LANGS = (process.env.LANGS ?? 'en').split(',')

// Seed state so app screens have something to show.
const seed = async (page, lang) => {
  await page.addInitScript((l) => { localStorage.setItem('taxipay:lang', l) }, lang)
}

const ROUTES = [
  ['landing', '/', { full: true }],
  ['scan', '/#/pay'],
  ['verify', '/#/pay/taxi-0142?amount=1500'],
  ['driver-welcome', '/#/driver'],
  ['register', '/#/driver/register'],
  ['design', '/#/design', { full: true }],
  ['notfound', '/#/nope'],
]

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome', headless: true })
const problems = []
for (const lang of LANGS) {
  for (const [w, h] of WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w < 500 ? 2 : 1 })
    const page = await ctx.newPage()
    await seed(page, lang)
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    for (const [name, path, opts = {}] of ROUTES) {
      if (filter && !name.includes(filter)) continue
      await page.goto(base + path, { waitUntil: 'networkidle' })
      await page.evaluate(() => document.fonts.ready)
      if (opts.full) {
        await page.evaluate(() => document.querySelectorAll('img[loading=lazy]').forEach((i) => { i.loading = 'eager' }))
        // walk the page so lazy images load and scroll-driven states settle
        await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 80)) } window.scrollTo({ top: 0, behavior: 'instant' }) })
        await page.waitForLoadState('networkidle')
        await page.waitForTimeout(1400) // let reveal transitions finish
      }
      await page.waitForTimeout(400)
      const overflow = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth
        const bad = []
        for (const el of document.querySelectorAll('body *')) {
          const r = el.getBoundingClientRect()
          if (r.width && (r.right > vw + 1 || r.left < -1)) {
            let p = el, clipped = false
            while ((p = p.parentElement)) { const s = getComputedStyle(p); if (/(hidden|clip|auto|scroll)/.test(s.overflowX)) { clipped = true; break } }
            if (!clipped) bad.push(`${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} ${Math.round(r.left)}→${Math.round(r.right)}`)
          }
        }
        return { scroll: document.documentElement.scrollWidth > vw, bad: bad.slice(0, 6) }
      })
      if (overflow.scroll || overflow.bad.length) problems.push(`[${lang} ${w}] ${name} overflow: ${overflow.bad.join(', ')}`)
      await page.screenshot({ path: join(out, `${name}-${w}-${lang}.png`), fullPage: !!opts.full })
    }
    if (errors.length) problems.push(`[${lang} ${w}] console: ${[...new Set(errors)].join(' | ')}`)
    await ctx.close()
  }
}
await browser.close()
console.log(problems.length ? problems.join('\n') : 'No overflow or console errors.')
