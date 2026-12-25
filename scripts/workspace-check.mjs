import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { dictionaries } from '../src/i18n/translations.js'

// Only run against a VITE_USE_DEMO_DATA=true build. Never send credentials outside localhost.
const origin = 'http://127.0.0.1:4281'
const server = await preview({ build: { outDir: '../demo' }, preview: { host: '127.0.0.1', port: 4281, strictPort: true } })
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/chromium' })
try {
  for (const [width, lang] of [[1440, 'en'], [360, 'ar'], [320, 'en'], [1024, 'ar']]) {
    const page = await browser.newPage({
      viewport: { width, height: 820 }, hasTouch: width < 500, serviceWorkers: 'block',
      reducedMotion: width === 320 ? 'reduce' : 'no-preference', colorScheme: lang === 'ar' ? 'dark' : 'light',
    })
    page.setDefaultTimeout(7000)
    const t = dictionaries[lang]
    const errors = []
    page.on('pageerror', err => errors.push(err.message))
    await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
    await page.addInitScript(language => localStorage.setItem('hr-locale', language), lang)
    await page.goto(origin)
    await page.fill('#email', 'qa@example.invalid')
    await page.fill('#password', 'abc')
    await page.press('#password', 'Enter')
    await page.getByRole('alert').waitFor()
    await page.fill('#password', crypto.randomUUID())
    await page.press('#password', 'Enter')
    await page.waitForURL(origin + '/dashboard')
    await page.locator('footer a[href="/employees"]').click()
    const rows = page.locator('tbody tr')
    const all = page.locator('thead input')
    await all.waitFor()
    assert.equal(await rows.count(), 6)
    await rows.first().locator('input').check()
    assert.ok(await all.evaluate(el => el.indeterminate))
    await all.check()
    assert.equal(await page.locator('tbody input:checked').count(), 6)
    const name = page.locator('thead button').first()
    await name.press('Enter')
    const names = () => page.locator('tbody td:nth-child(2) p:first-child').allTextContents()
    const first = await names()
    const next = page.getByRole('button', { name: t.employees.next, exact: true })
    await next.click()
    assert.equal(await rows.count(), 4)
    const ordered = first.concat(await names())
    assert.deepEqual(ordered, [...ordered].sort(new Intl.Collator(lang, { sensitivity: 'base', numeric: true }).compare))
    const code = (await rows.first().innerText()).match(/EMP-\d+/)[0]
    await rows.first().press('Enter')
    const dialog = page.locator('[role=dialog]')
    await dialog.waitFor()
    assert.ok((await dialog.innerText()).includes(code))
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    await name.click()
    assert.equal((await names())[0], ordered.at(-1))
    assert.equal(await page.locator('th[aria-sort]').getAttribute('aria-sort'), 'descending')
    if (process.env.QA_SHOTS) await page.locator('main .card').screenshot({ path: '../qa/table-' + width + '.png' })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.locator('.section-heading input').fill(code)
    assert.equal(await rows.count(), 1)
    await rows.first().click()
    await dialog.waitFor()
    assert.ok((await dialog.innerText()).includes(code))
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })

    for (const kind of ['Leave', 'Employee', 'Department', 'Role']) {
      if (kind === 'Leave') await page.locator('footer a[href="/leaves"]').click()
      if (kind === 'Employee') await page.locator('footer a[href="/settings"]').click()
      if (kind !== 'Leave') {
        await page.getByRole('button', { name: t.settings['tab' + kind + 's'], exact: true }).click()
        await page.locator(kind === 'Employee' ? '#employee-name' : 'main form input').first().fill('QA ' + kind)
        await page.locator('main form button[type=submit]').click()
      }
      const list = page.getByTitle(kind === 'Leave' ? t.leaves.deleteLeave : t.settings['remove' + kind], { exact: true })
      const trigger = kind === 'Leave' ? list.first() : page.locator('main button[title][aria-label$="QA ' + kind + '"]')
      await trigger.waitFor()
      const count = await list.count()
      const modal = page.locator('dialog[open]')
      await trigger.click()
      await modal.waitFor()
      const buttons = modal.locator('button')
      assert.ok(await buttons.first().evaluate(el => el === document.activeElement))
      await page.keyboard.press('Shift+Tab')
      assert.ok(await buttons.last().evaluate(el => el === document.activeElement))
      await page.keyboard.press('Escape')
      await modal.waitFor({ state: 'hidden' })
      assert.ok(await trigger.evaluate(el => el === document.activeElement))
      await trigger.click()
      await buttons.first().click()
      assert.equal(await list.count(), count)
      await trigger.click()
      await buttons.nth(1).click()
      await modal.waitFor({ state: 'hidden' })
      assert.equal(await list.count(), count - 1)
    }
    assert.deepEqual(errors, [])
    console.log(width, lang, 'PASS')
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}
