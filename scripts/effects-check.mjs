import { dictionaries } from '../src/i18n/translations.js'
import { preview } from 'vite'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

// Build with VITE_USE_DEMO_DATA=true npm run build -- --outDir ../demo first.
const origin = 'http://127.0.0.1:4199'
const server = await preview({ build: { outDir: '../demo' }, preview: { host: '127.0.0.1', port: 4199, strictPort: true } })
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/chromium' })
try {
  for (const mode of ['ltr', 'rtl', 'touch', 'reduced', 'fallback']) {
    const touch = mode === 'touch'
    const reduced = mode === 'reduced'
    const page = await browser.newPage({
      viewport: { width: touch ? 360 : 1440, height: 920 },
      hasTouch: touch, isMobile: touch, colorScheme: 'light', serviceWorkers: 'block',
      reducedMotion: reduced ? 'reduce' : 'no-preference',
    })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    page.setDefaultTimeout(5000)
    await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
    await page.addInitScript(mode => {
      if (mode === 'fallback') document.startViewTransition = undefined
      if (mode === 'rtl') localStorage.setItem('hr-locale', 'ar')
    }, mode)
    await page.goto(origin)
    const theme = page.getByRole('switch')
    const submit = page.locator('button[type=submit]')
    const select = async (selection, dark) => {
      await page.locator('[data-theme-selection=' + selection + ']').waitFor()
      await page.waitForFunction(d => document.documentElement.classList.contains('dark') === d, dark)
    }
    await select('system', false)
    await theme.press('Enter')
    await select('dark', true)
    await page.waitForTimeout(130)
    const animations = await page.evaluate(() => document.getAnimations().map(a => a.animationName).filter(Boolean))
    if (reduced || mode === 'fallback') assert.ok(!animations.some(a => a.startsWith('reveal-theme')))
    else assert.ok(animations.includes(mode === 'rtl' ? 'reveal-theme-rtl' : 'reveal-theme'), JSON.stringify(animations))
    await page.reload()
    await select('dark', true)
    assert.equal(await page.locator('input[type=email]').evaluate(e => getComputedStyle(e).backgroundColor), 'rgb(22, 26, 38)')
    assert.equal(await page.locator('.sign-in-card').evaluate(e => getComputedStyle(e).borderRadius), '11px')
    await page.locator('.theme-switch').click()
    await select('light', false)
    await page.waitForTimeout(780)
    await theme.press('Space')
    await select('dark', true)
    await page.evaluate(() => localStorage.removeItem('metrixa-hr:theme:v1'))
    await page.reload()
    await select('system', false)
    await page.emulateMedia({ colorScheme: 'dark' })
    await select('system', true)
    await page.reload()
    await select('system', true)
    await page.emulateMedia({ colorScheme: 'light' })
    await select('system', false)
    await page.locator('input[type=email]').fill('demo@example.invalid')
    await page.locator('input[type=password]').fill(crypto.randomUUID())
    await submit.scrollIntoViewIfNeeded()
    await page.waitForTimeout(180)
    const stars = submit.locator('.login-spark')
    assert.equal(await stars.count(), 6)
    assert.equal(await stars.first().evaluate(el => getComputedStyle(el).pointerEvents), 'none')
    if (!touch) {
      await submit.hover()
      await page.waitForTimeout(1050)
      assert.equal(await stars.first().evaluate(el => getComputedStyle(el).opacity), '1')
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      if (reduced) assert.equal(await stars.first().evaluate(el => getComputedStyle(el).transitionDuration), '0s')
      await page.screenshot({ path: '../qa/stars-' + mode + '.png' })
      await page.mouse.move(1, 1)
      await page.waitForTimeout(780)
    }
    const start = await submit.boundingBox()
    const x = start.x + start.width / 2
    const y = start.y + start.height / 2
    await page.mouse.move(x + 30, y - 50)
    await page.waitForTimeout(260)
    const moved = await submit.boundingBox()
    const distance = Math.hypot(moved.x - start.x, moved.y - start.y)
    console.log(mode, 'pull px', distance.toFixed(2), animations)
    if (touch || reduced) assert.equal(distance, 0)
    else assert.ok(distance > 1 && distance < 6 && moved.x > start.x && moved.y < start.y)
    assert.ok(Math.abs(start.height - moved.height) < 0.01)
    assert.ok(Math.abs(start.width - moved.width) < 0.01)
    await page.mouse.move(1, 1)
    await page.waitForTimeout(800)
    const end = await submit.boundingBox()
    assert.ok(Math.hypot(end.x - start.x, end.y - start.y) < 0.15)
    if (touch) await submit.tap()
    else if (reduced) await submit.press('Enter')
    else {
      await page.mouse.move(x + 30, y)
      await page.waitForTimeout(170)
      await page.mouse.click(x + 30, y)
    }
    await page.waitForURL(origin + '/dashboard')
    await page.locator('.recharts-surface').first().waitFor()
    await page.locator('.theme-switch').click()
    await select('dark', true)
    await page.waitForTimeout(780)
    for (const path of ['dashboard', 'employees', 'leaves', 'calendar', 'reports', 'settings']) {
      await page.goto(origin + '/' + path)
      await select('dark', true)
      await page.locator('main .card').first().waitFor()
      assert.equal(await page.locator('main .card').first().evaluate(e => getComputedStyle(e).backgroundColor), 'rgb(22, 26, 38)')
      assert.equal(await page.locator('nav .magnetic-action, input.magnetic-action, td .magnetic-action').count(), 0)
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      if (path === 'employees') {
        await page.locator('tbody tr').first().click()
        const dialog = page.getByRole('dialog')
        await dialog.waitFor()
        assert.equal(await dialog.evaluate(e => getComputedStyle(e).backgroundColor), 'rgb(22, 26, 38)')
        await page.keyboard.press('Escape')
      }
    }
    if (mode === 'ltr' || mode === 'rtl') {
      async function clickMoving(action) {
        await action.scrollIntoViewIfNeeded()
        await page.mouse.move(1, 1)
        await page.waitForTimeout(650)
        const box = await action.boundingBox()
        const cx = box.x + box.width / 2 + 22
        const cy = box.y + box.height / 2
        await page.mouse.move(cx, cy)
        await page.waitForTimeout(160)
        assert.ok((await action.boundingBox()).x > box.x + 1)
        await page.mouse.click(cx, cy)
      }
      await page.locator('#annualLeaveEntitlement').fill('-1')
      assert.ok(await submit.isDisabled())
      assert.ok(await submit.locator('.star-border').isHidden())
      await page.locator('#annualLeaveEntitlement').fill('21')
      await page.locator('#employee-name').fill('Motion Test')
      await clickMoving(submit)
      await page.getByText('Motion Test', { exact: true }).waitFor()
      await page.getByRole('button', { name: dictionaries[mode === 'rtl' ? 'ar' : 'en'].settings.editEmployee + ' Motion Test', exact: true }).click()
      await page.locator('#employee-name').fill('Motion Edited')
      await clickMoving(submit)
      await page.getByText('Motion Edited', { exact: true }).waitFor()
      await page.locator('nav a[href="/leaves"]').click()
      await page.getByRole('button', { name: dictionaries[mode === 'rtl' ? 'ar' : 'en'].leaves.addTitle, exact: true }).click()
      await page.locator('form button').first().click()
      await page.getByText('Motion Edited', { exact: true }).click()
      await clickMoving(submit)
      assert.equal(await page.locator('tbody tr').filter({ hasText: 'Motion Edited' }).count(), 1)
    }
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  await browser.close()
  server.httpServer.close()
}
