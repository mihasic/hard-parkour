import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'

const base = '/games/hard-parkour/'
const server = process.env.ARCADE_URL ? null : await preview({
  base, preview: { host: '127.0.0.1', port: 0 },
})
let browser
try {
  browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL,
    args: ['--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
  page.setDefaultTimeout(90000)
  const errors = []
  const loaded = new Set()
  page.on('pageerror', err => errors.push(err.message))
  page.on('requestfailed', req => errors.push(req.url()))
  page.on('response', res => {
    if (res.status() >= 400) errors.push(res.url())
    if (res.ok()) loaded.add(new URL(res.url()).pathname)
  })
  await page.goto(process.env.ARCADE_URL || server.resolvedUrls.local[0])
  await page.waitForFunction(() => document.querySelector('#score')?.textContent.trim().length > 0)
  await page.waitForLoadState('networkidle')
  await page.waitForSelector('canvas')
  if (process.env.SCREENSHOT) await page.screenshot({ path: process.env.SCREENSHOT })
  await page.keyboard.press('Space')
  await page.waitForFunction(() => document.querySelector('#time').textContent !== '00:00.00')
  await page.keyboard.press('Escape')
  await page.locator('#menu').waitFor()
  await page.locator('#resume').click()
  await page.locator('#pause').click()
  await page.locator('#menu').waitFor()
  await page.locator('#resume').click()
  await page.locator('#menu').waitFor({ state: 'hidden' })
  assert.deepEqual(errors, [])
  for (const asset of ['runner.glb', 'brick.jpg', 'asphalt_02.jpg', 'concrete_floor_02.jpg']) {
    assert(loaded.has(base + asset), 'Missing game asset: ' + asset)
  }
  console.log('Highline loaded, jumped, paused and resumed with all four game assets.')
} finally {
  await browser?.close()
  await server?.close()
}
