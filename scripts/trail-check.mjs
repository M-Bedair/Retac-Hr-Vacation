import { preview } from 'vite'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

// Run against the same isolated demo build as scripts/demo-check.mjs.
const origin = 'http://127.0.0.1:4202'
const server = await preview({ build: { outDir: '../demo' }, preview: { host: '127.0.0.1', port: 4202, strictPort: true } })
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/chromium' })
try {
  for (const mode of ['light', 'dark', 'touch', 'reduce']) {
    const touch = mode === 'touch'
    const page = await browser.newPage({
      viewport: { width: touch ? 360 : 1440, height: 900 },
      isMobile: touch, hasTouch: touch, deviceScaleFactor: mode === 'dark' ? 2.5 : 1,
      colorScheme: mode === 'dark' ? 'dark' : 'light', serviceWorkers: 'block',
      reducedMotion: mode === 'reduce' ? 'reduce' : 'no-preference',
    })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    page.setDefaultTimeout(5000)
    await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
    await page.addInitScript(() => {
      window.paintColors = new Set()
      window.paints = 0
      const original = CanvasRenderingContext2D.prototype.fillRect
      CanvasRenderingContext2D.prototype.fillRect = function (...args) {
        window.paintColors.add(this.fillStyle)
        window.paints++
        return original.apply(this, args)
      }
    })
    await page.goto(origin)
    if (mode === 'dark') await page.getByLabel('Switch language').click()
    const canvas = page.locator('main canvas')
    await canvas.waitFor()
    assert.equal(await canvas.evaluate(c => getComputedStyle(c).pointerEvents), 'none')
    await page.waitForTimeout(200)
    const sample = (x, y) => canvas.evaluate((c, [x, y]) => {
      const d = Math.min(devicePixelRatio, 2)
      return [...c.getContext('2d').getImageData(x * d, y * d, 1, 1).data]
    }, [x, y])
    await page.mouse.move(35, 77)
    await page.waitForTimeout(100)
    if (touch || mode === 'reduce') {
      assert.equal(await canvas.evaluate(c => c.width), 0)
      assert.equal(await page.evaluate(() => window.paints), 0)
    } else {
      const litCells = () => canvas.evaluate(c => {
        const d = Math.min(devicePixelRatio, 2)
        const data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
        const lit = []
        for (let y = 7; y * d < c.height; y += 14) {
          for (let x = 7; x * d < c.width; x += 14) {
            if (data[4 * (y * d * c.width + x * d) + 3]) lit.push([x, y])
          }
        }
        return lit
      })
      assert.deepEqual(await litCells(), [[21, 77], [35, 77]])
      if (process.env.GLARE_SHOTS) await page.screenshot({ path: '../qa/pair-' + mode + '.png', clip: { x: 0, y: 42, width: 105, height: 80 } })
      await page.mouse.move(35, 147)
      await page.waitForTimeout(65)
      assert.deepEqual(await litCells(), [[21, 77], [35, 77], [35, 133], [35, 147]])
      await page.mouse.move(35, 77)
      await page.waitForTimeout(60)
      const initial = await sample(35, 77)
      assert.equal(initial[3], 255)
      await page.mouse.move(245, 77, { steps: 15 })
      assert.equal((await sample(245, 77))[3], 255)
      const faded = await sample(35, 77)
      assert.ok(faded[3] > 0 && faded[3] < 255)
      assert.ok(initial.slice(0, 3).every((channel, i) => Math.abs(channel - faded[i]) < 6))
      if (process.env.GLARE_SHOTS) await page.screenshot({ path: '../qa/trail-' + mode + '.png', clip: { x: 0, y: 42, width: 300, height: 95 } })
      await page.mouse.move(610, 95, { steps: 40 })
      await page.mouse.move(35, 140, { steps: 45 })
      await page.mouse.move(610, 77, { steps: 45 })
      await page.mouse.move(35, 75, { steps: 45 })
      await page.waitForTimeout(80)
      assert.equal(await page.evaluate(() => window.paintColors.size), 120)
      await page.locator('input[type=email]').hover()
      await page.waitForTimeout(1500)
      const count = await page.evaluate(() => window.paints)
      assert.ok(await canvas.evaluate(c => !c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some(Boolean)))
      await page.waitForTimeout(120)
      assert.equal(await page.evaluate(() => window.paints), count)
      await page.setViewportSize({ width: 1280, height: 850 })
      await page.waitForTimeout(150)
      assert.equal(await canvas.evaluate(c => c.width), mode === 'dark' ? 2560 : 1280)
      await page.mouse.move(49, 91)
      await page.waitForTimeout(90)
      assert.equal((await sample(49, 91))[3], 255)
      await page.locator('main').dispatchEvent('pointerleave', { pointerType: 'mouse' })
      await page.waitForTimeout(1400)
      assert.equal((await sample(49, 91))[3], 0)
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.waitForFunction(() => document.querySelector('canvas').width === 0)
    }
    console.log(mode, await page.evaluate(() => window.paintColors.size), 'painted colors')
    await page.fill('input[type=email]', 'test@example.invalid')
    await page.fill('input[type=password]', crypto.randomUUID())
    const button = page.locator('button[type=submit]')
    if (touch) await button.tap()
    else await button.click()
    await page.waitForURL(origin + '/dashboard')
    assert.equal(await page.locator('main canvas').count(), 0)
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  await browser.close()
  server.httpServer.close()
}
