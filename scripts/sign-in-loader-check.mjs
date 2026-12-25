import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { chromium } from 'playwright-core'
import { dictionaries } from '../src/i18n/translations.js'

process.env.VITE_USE_DEMO_DATA = 'true'
const origin = 'http://127.0.0.1:4289'
const server = await createServer({ server: { host: '127.0.0.1', port: 4289, strictPort: true, hmr: false } })
await server.listen()
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/chromium' })
try {
  for (const [width, lang, reduced] of [[1440, 'en', false], [360, 'ar', false], [320, 'en', true]]) {
    const page = await browser.newPage({
      viewport: { width, height: 850 }, hasTouch: width < 500, serviceWorkers: 'block',
      colorScheme: lang === 'ar' ? 'dark' : 'light', reducedMotion: reduced ? 'reduce' : 'no-preference',
    })
    page.setDefaultTimeout(9000)
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
    await page.addInitScript(language => {
      localStorage.setItem('hr-locale', language)
      window.appearances = 0
      new MutationObserver(records => {
        for (const record of records) for (const node of record.addedNodes) {
          if (node.matches?.('.sign-in-pending') || node.querySelector?.('.sign-in-pending')) window.appearances++
        }
      }).observe(document, { childList: true, subtree: true })
    }, lang)
    await page.goto(origin)
    const card = page.locator('.sign-in-card')
    const loader = page.locator('.sign-in-pending')
    await card.waitFor()
    assert.equal(await page.evaluate(() => window.appearances), 0)
    // Gate the demo repository only, without timers or changes to application code.
    await page.evaluate(async () => {
      const { repository, dataMode } = await import('/src/data/index.js')
      if (dataMode !== 'demo') throw Error('Expected local demo')
      const login = repository.auth.signIn.bind(repository.auth)
      const subscribe = repository.subscribe.bind(repository)
      window.calls = 0
      repository.auth.signIn = async (...args) => {
        if (args[2] !== document.querySelector("form input[type=checkbox]").checked) throw Error("Persistence mismatch")
        window.calls++
        await new Promise(resolve => { window.releaseAuth = resolve })
        return login(...args)
      }
      repository.subscribe = callback => subscribe(data => { window.releaseData = () => callback(data) })
    })
    const remember = page.locator('form input[type=checkbox]')
    assert.equal(await remember.isChecked(), false)
    if (lang === 'ar') await remember.check()
    await page.fill('#email', 'qa@example.invalid')
    for (const attempt of [1, 2]) {
      await page.fill('#password', attempt === 1 ? 'bad' : crypto.randomUUID())
      await page.locator('button[type=submit]').scrollIntoViewIfNeeded()
      const size = await card.boundingBox()
      if (width < 500) await page.tap('button[type=submit]')
      else await page.press('#password', 'Enter')
      await loader.waitFor()
      assert.equal(await loader.innerText(), dictionaries[lang].login.submitting)
      assert.equal(await loader.getAttribute('role'), 'status')
      assert.ok(await page.locator('button[type=submit]').isDisabled())
      const pending = await card.boundingBox()
      if (attempt === 1) assert.equal(size.height, pending.height)
      assert.equal(size.width, pending.width)
      await page.evaluate(() => {
        document.querySelector('form').requestSubmit()
        document.querySelector('form').requestSubmit()
      })
      assert.equal(await page.evaluate(() => window.calls), attempt)
      assert.equal(await loader.evaluate(el => el.getAnimations({ subtree: true }).filter(a => a.animationName?.startsWith('retac-login-')).length), reduced ? 0 : 11)
      if (process.env.QA_SHOTS && attempt === 1) await card.screenshot({ path: '../qa/hamster-' + width + '.png' })
      await page.evaluate(() => window.releaseAuth())
      await loader.waitFor({ state: 'detached' })
      if (attempt === 1) {
        await page.getByRole('alert').waitFor()
        assert.ok(await page.locator('button[type=submit]').isEnabled())
      }
    }
    await page.waitForFunction(() => typeof window.releaseData === 'function')
    assert.equal(await loader.count(), 0)
    await page.evaluate(() => window.releaseData())
    await page.locator('.dashboard-cards').waitFor()
    await page.locator('footer a[href="/employees"]').click()
    await page.locator('tbody tr').first().waitFor()
    assert.equal(await page.evaluate(() => window.appearances), 2)
    assert.deepEqual(errors, [])
    console.log(width, lang, 'PASS')
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}
