import { preview } from 'vite'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

// Build with VITE_USE_DEMO_DATA=true npm run build -- --outDir ../demo first.
const origin = 'http://127.0.0.1:4201'
const server = await preview({ build: { outDir: '../demo' }, preview: { host: '127.0.0.1', port: 4201, strictPort: true } })
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/chromium' })
try {
  for (const mode of ['light', 'dark', 'touch', 'reduce']) {
    const mobile = mode === 'touch'
    const page = await browser.newPage({
      viewport: { width: mobile ? 360 : 1440, height: 900 },
      isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block',
      colorScheme: mode === 'dark' ? 'dark' : 'light',
      reducedMotion: mode === 'reduce' ? 'reduce' : 'no-preference',
    })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.route('**/*', r => new URL(r.request().url()).origin === origin ? r.continue() : r.abort())
    page.setDefaultTimeout(4500)
    await page.goto(origin)
    if (mode === 'dark') await page.getByLabel('Switch language').click()
    await page.fill('input[type=email]', 'test@example.invalid')
    await page.fill('input[type=password]', crypto.randomUUID())
    await page.click('button[type=submit]')
    await page.waitForURL(origin + '/dashboard')
    const layers = page.locator('.card-glare')
    await layers.first().waitFor()
    assert.equal(await layers.count(), 4)
    assert.equal(await page.locator('html').getAttribute('dir'), mode === 'dark' ? 'rtl' : 'ltr')
    const card = layers.first().locator('..')
    const box = await card.boundingBox()
    const read = () => layers.first().evaluate(layer => {
      const style = getComputedStyle(layer, '::before')
      const matrix = new DOMMatrix(style.transform === 'none' ? undefined : style.transform)
      return { x: matrix.m41, y: matrix.m42, opacity: style.content === 'none' ? 0 : Number(style.opacity) }
    })
    const move = async (x, y) => {
      await page.mouse.move(box.x + x, box.y + y)
      await page.waitForTimeout(340)
      return read()
    }
    const a = await move(45, 38)
    if (mobile || mode === 'reduce') {
      if (mobile) await card.tap()
      assert.equal(a.opacity, 0)
      assert.equal(await page.locator('[data-lit]').count(), 0)
    } else {
      const b = await move(box.width - 65, 85)
      assert.ok(b.x - a.x > 100 && b.y > a.y)
      assert.equal(b.opacity, mode === 'dark' ? 0.38 : 0.55)
      assert.deepEqual(await card.boundingBox(), box)
      assert.equal(await layers.first().evaluate(el => getComputedStyle(el).pointerEvents), 'none')
      assert.equal(await layers.first().evaluate(el => getComputedStyle(el).overflow), 'hidden')
      if (process.env.GLARE_SHOTS) await card.screenshot({ path: '../qa/card-' + mode + '.png' })
      await page.mouse.move(4, 4)
      await page.waitForTimeout(100)
      const mid = await read()
      assert.ok(mid.opacity > 0 && mid.opacity < b.opacity)
      await page.waitForTimeout(230)
      assert.equal((await read()).opacity, 0)
      await move(55, 40)
      await card.dispatchEvent('pointercancel', { pointerType: 'mouse' })
      await page.waitForTimeout(320)
      assert.equal((await read()).opacity, 0)
      await move(65, 45)
      await page.emulateMedia({ reducedMotion: 'reduce' })
      assert.equal((await read()).opacity, 0)
      await page.emulateMedia({ reducedMotion: 'no-preference' })
    }
    const go = async path => {
      if (mobile) await page.locator('header button').first().tap()
      await page.locator('nav a[href="/' + path + '"]').click()
      await page.waitForURL(origin + '/' + path)
    }
    await go('employees')
    await page.locator('tbody tr').first().click()
    await page.locator('[role=dialog]').waitFor()
    await page.waitForTimeout(500)
    assert.equal(await layers.count(), 4)
    assert.equal(await page.locator('table .card-glare').count(), 0)
    await card.hover()
    await page.waitForTimeout(330)
    if (!mobile && mode !== 'reduce') assert.ok((await read()).opacity > 0)
    if (process.env.GLARE_SHOTS && !mobile) await card.locator('..').screenshot({ path: '../qa/employee-' + mode + '.png' })
    await page.locator('[role=dialog] button').first().click()
    await page.locator('[role=dialog]').waitFor({ state: 'hidden' })
    await go('reports')
    await layers.first().waitFor()
    assert.equal(await layers.count(), 1)
    await card.hover()
    await page.locator('main select').selectOption({ index: 1 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    assert.deepEqual(errors, [])
    console.log(mode, 'PASS', a)
    await page.close()
  }
} finally {
  await browser.close()
  server.httpServer.close()
}
