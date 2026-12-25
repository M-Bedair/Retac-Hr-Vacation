import { preview } from 'vite'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { dictionaries } from '../src/i18n/translations.js'

// Run against a local VITE_USE_DEMO_DATA=true preview. External traffic is blocked.
const server = await preview({ build: { outDir: '../demo' }, preview: { host: '127.0.0.1', port: 4198, strictPort: true } })
const origin = 'http://127.0.0.1:4198'
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/chromium' })
try {
  for (const width of [360, 768, 1440]) for (const lang of ['en', 'ar']) {
    const page = await browser.newPage({ viewport: { width, height: 850 }, reducedMotion: 'reduce', serviceWorkers: 'block' })
    page.setDefaultTimeout(4000)
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
    const t = dictionaries[lang]
    async function check() {
      await page.waitForTimeout(230)
      const size = await page.evaluate(() => document.documentElement.scrollWidth)
      if (size > width) errors.push([page.url(), size])
    }
    async function go(path) {
      if (width < 1024) await page.getByLabel(t.nav.openMenu).click()
      await page.locator('nav a[href="/' + path + '"]').click()
      await page.waitForURL(origin + '/' + path)
      await check()
    }
    await page.goto(origin)
    if (lang === 'ar') await page.getByLabel(dictionaries.en.nav.switchLanguage).click()
    await check()
    assert.equal(await page.locator('html').getAttribute('dir'), lang === 'ar' ? 'rtl' : 'ltr')
    async function login() {
      for (const type of ['email', 'password']) {
        const input = page.locator('input[type=' + type + ']')
        assert.equal(await input.inputValue(), '')
        await input.fill(type === 'email' ? 'test@example.invalid' : crypto.randomUUID())
      }
      await page.click('button[type=submit]')
    }
    await login()
    await page.waitForURL(origin + '/dashboard')
    await page.getByText(t.employees.usageByType, { exact: true }).waitFor()
    await page.getByText(t.employees.daysByMonth, { exact: true }).waitFor()
    assert.equal(await page.locator('header h1').innerText(), t.nav.dashboard)
    assert.equal(await page.locator('nav a').first().getAttribute('href'), '/dashboard')
    assert.equal(await page.locator('main .card').count(), 6)
    assert.equal(await page.locator('main table').count(), 0)
    await check()
    if (width >= 768) {
      await page.locator('header input').fill('EMP-004')
      await page.locator('header button').filter({ hasText: 'EMP-004' }).click()
      await page.locator('[role=dialog]').waitFor()
      await page.keyboard.press('Escape')
      await page.locator('[role=dialog]').waitFor({ state: 'hidden' })
      await go('dashboard')
    }
    await go('employees')
    assert.equal(await page.locator('header h1').innerText(), t.nav.employees)
    assert.equal(await page.getByText(t.employees.usageByType, { exact: true }).count(), 0)
    assert.equal(await page.locator('main .card').count(), 1)
    const filter = page.locator('main input')
    await filter.fill('EMP-004')
    assert.equal(await page.locator('tbody tr').count(), 1)
    assert.match(await page.locator('tbody').innerText(), /EMP-004/)
    await filter.clear()
    const all = await page.locator('tbody tr').count()
    await page.locator('main select').selectOption({ index: 1 })
    assert.ok(await page.locator('tbody tr').count() < all)
    await page.locator('main select').selectOption('all')
    await page.locator('tbody tr').first().press('Enter')
    await page.locator('[role=dialog]').waitFor()
    await page.keyboard.press('Escape')
    await page.locator('[role=dialog]').waitFor({ state: 'hidden' })
    await page.locator('main a[href="/settings"]').click()
    await page.waitForURL(origin + '/settings')
    await check()
    await page.locator('form input').first().fill('Demo Tester')
    await page.click('button[type=submit]')
    await page.getByText('Demo Tester', { exact: true }).first().waitFor()
    for (const tab of ['tabDepartments', 'tabRoles', 'tabRules']) {
      await page.getByRole('button', { name: t.settings[tab], exact: true }).click()
      await check()
    }
    await go('leaves')
    await page.locator('form button').first().click()
    await page.getByText('Demo Tester', { exact: true }).click()
    await page.click('button[type=submit]')
    await page.locator('tbody').getByText('Demo Tester').waitFor()
    await go('calendar')
    await page.getByLabel(t.calendar.nextMonth).click()
    assert.equal(await page.locator(".grid-cols-7 button[aria-pressed=true]").innerText().then(s => s.trim().split("\n")[0]), "1")
    assert.equal(await page.locator('.grid-cols-7 button').count(), 42)
    await go('reports')
    const option = page.locator('main select option').filter({ hasText: 'Demo Tester' })
    await page.locator('main select').selectOption(await option.getAttribute('value'))
    await page.locator('main input[type=date]').first().fill('2099-01-01')
    await page.locator('[role=status]').waitFor()
    await go('employees')
    await page.click('[aria-haspopup=menu]')
    await page.locator('[role=switch]').click()
    await page.locator('html.dark').waitFor()
    if (!await page.locator('[role=menu]').isVisible()) await page.click('[aria-haspopup=menu]')
    await page.getByRole('menuitem', { name: t.nav.signOut }).click()
    await page.waitForURL(origin + '/login')
    await login()
    await page.waitForURL(origin + '/dashboard')
    await page.goto(origin + '/unknown')
    await page.waitForURL(origin + '/dashboard')
    for (const path of ['dashboard', 'employees?employee=EMP-004', 'leaves', 'reports', 'calendar', 'settings']) {
      await page.evaluate(() => localStorage.removeItem('metrixa-hr:session:v1'))
      await page.goto(origin + '/' + path)
      await page.waitForURL(origin + '/login')
      await login()
      await page.waitForURL(origin + '/' + path)
      assert.equal(await page.locator('header h1').innerText(), t.nav[path.split('?')[0]])
      if (path.startsWith('employees')) await page.locator('[role=dialog]').waitFor()
    }
    console.log(width, lang, errors)
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  await browser.close()
  server.httpServer.close()
}
