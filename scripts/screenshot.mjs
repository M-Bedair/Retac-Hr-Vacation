import { chromium } from 'playwright-core'

const BASE = 'http://localhost:4173'
const OUT = process.argv[2] || '/downloads'
const EXTRA = process.argv[3] || '/tmp'

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--force-device-scale-factor=1'],
})

async function makePage({ session = true, width = 1440, height = 900, dsf = 1.5 } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dsf })
  if (session) {
    await context.addInitScript(() => {
      window.localStorage.setItem(
        'metrixa-hr:session:v1',
        JSON.stringify({ uid: 'demo-admin', email: 'admin@metrixa.co', displayName: 'Farah Mahfouz', role: 'Admin' }),
      )
    })
  }
  const page = await context.newPage()
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.log('console error:', msg.text())
  })
  page.on('pageerror', (err) => console.log('page error:', err.message))
  return page
}

async function settle(page) {
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(900)
}

async function shot(page, path, file, { fullPage = true, dir = OUT } = {}) {
  await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded' })
  await settle(page)
  await page.screenshot({ path: `${dir}/${file}`, fullPage })
  console.log('saved', `${dir}/${file}`)
}

const page = await makePage()
await shot(page, '/employees', '01-employees.png')
await shot(page, '/employees?employee=EMP-004', '02-employee-popup.png', { fullPage: false })
await shot(page, '/leaves', '03-leaves.png')
await shot(page, '/calendar', '04-calendar.png')
await shot(page, '/reports', '05-reports.png')
await shot(page, '/settings', '06-settings.png')

// Extras for my own verification, not part of the delivery.
const login = await makePage({ session: false })
await shot(login, '/login', 'check-login.png', { dir: EXTRA, fullPage: false })
const mobile = await makePage({ width: 390, height: 844, dsf: 2 })
await shot(mobile, '/employees', 'check-mobile.png', { dir: EXTRA })

// Interaction check: add a leave through the form and read the confirmation.
await page.goto(`${BASE}/leaves`, { waitUntil: 'domcontentloaded' })
await settle(page)
await page.getByRole('button', { name: /Select employee by code or name/ }).click()
await page.locator('input[placeholder="Type a name or code"]').fill('EMP-008')
await page.locator('button:has-text("Ahmed Zaki")').first().click()
await page.getByRole('button', { name: /Choose leave type/ }).click()
await page.locator('button:has-text("Casual")').first().click()
await page.getByRole('button', { name: /Add leave/ }).click()
await page.waitForTimeout(700)
const flash = await page.locator('p:has-text("Remaining balance")').first().textContent()
console.log('FORM RESULT:', flash)
await page.screenshot({ path: `${EXTRA}/check-form.png`, fullPage: false })

await browser.close()
