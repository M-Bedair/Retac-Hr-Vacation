// Run only against a VITE_USE_DEMO_DATA=true build. Block all external requests.
import { preview } from 'vite'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { dictionaries } from '../src/i18n/translations.js'

const origin = 'http://127.0.0.1:4283'
const server = await preview({ build: { outDir: '../demo' }, preview: { host: '127.0.0.1', port: 4283, strictPort: true } })
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/chromium' })
try {
  for (const [width,height,lang,theme] of [[1366,768,'en','light'],[390,844,'ar','dark'],[1280,720,'ar','dark'],[390,844,'en','light']]) {
    const mobile = width < 600
    const p = await browser.newPage({ viewport:{width,height}, hasTouch:mobile, reducedMotion:mobile?'reduce':'no-preference', serviceWorkers:'block' })
    const errors = []
    p.on('pageerror', e => errors.push(e.message))
    p.setDefaultTimeout(4500)
    await p.route('**/*', r => new URL(r.request().url()).origin === origin ? r.continue() : r.abort())
    await p.addInitScript(([lang,theme]) => {
      localStorage.setItem('hr-locale',lang)
      localStorage.setItem('metrixa-hr:theme:v1',theme)
    },[lang,theme])
    const t = dictionaries[lang]
    const shot = async name => {
      await p.waitForTimeout(450)
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name)
      if (process.env.QA_SHOTS) await p.screenshot({path:'../qa/final-'+width+'-'+lang+'-'+name+'.png'})
    }
    const go = async path => { await p.goto(origin+'/'+path); await p.locator('header h1').waitFor() }
    const button = name => p.getByRole('button',{ name, exact:true })
    await p.goto(origin+'/employees')
    await p.fill('#email','demo@example.invalid')
    await shot('login')
    assert.equal(await p.evaluate(()=>document.documentElement.scrollHeight),height)
    await p.fill('#password',crypto.randomUUID())
    await p.press('#password','Enter')
    await p.locator('main tbody tr').first().waitFor()
    const y = await p.evaluate(() => new Date().getFullYear())
    await p.evaluate(y => {
      const employee = {id:'qa',code:'QA-1',name:'Demo Employee',department:'QA',jobTitle:'QA',status:'active',joinDate:'2019-01-01',annualLeaveEntitlement:21,weeklyRestEntitlement:52}
      const leave = {id:'l1',employeeId:'qa',type:'annual',from:y+'-01-01',to:y+'-01-20',days:20}
      localStorage.setItem('metrixa-hr:data:v1', JSON.stringify({employees:[employee],leaves:[leave],credits:[]}))
    }, y)
    await go('employees')
    const modal = p.locator('[role=dialog]')
    const submit = modal.locator('[type=submit]')
    const closed = () => modal.waitFor({state:'hidden'})
    const add = button(t.settings.addEmployee)
    await add.click()
    await p.fill('#employee-name','Should cancel')
    await p.keyboard.press('Escape')
    await closed()
    assert.equal(await p.locator('tbody tr').count(),1)
    await add.click()
    await p.fill('#employee-name','Empty Report')
    const code = modal.locator('form input').first()
    await code.fill('QA-1')
    await submit.click()
    await modal.locator('[role=alert]').waitFor()
    await code.fill('QA-2')
    await shot('create')
    await submit.click()
    await closed()
    await p.locator('tbody tr').filter({hasText:'Empty Report'}).waitFor()
    assert.equal(new URL(p.url()).pathname,'/employees')
    await p.locator('tbody tr').filter({hasText:'Demo Employee'}).click()
    const flip = p.locator('.employee-summary')
    await shot('front')
    if (mobile) await flip.tap()
    else await flip.hover()
    await shot('back')
    assert.equal(await flip.getAttribute('aria-pressed'),'true')
    assert.deepEqual((await flip.locator('.summary-leave strong').allTextContents()).map(parseFloat),[21,52,73,20,53])
    await flip.press('Space')
    assert.equal(await flip.getAttribute('aria-pressed'),'false')
    await p.keyboard.press('Escape')
    await closed()
    await go('leaves')
    const credit = button(lang === 'ar' ? 'إضافة رصيد تعويضي' : 'Add compensatory leave')
    const openCredit = async () => {
      await credit.click()
      await modal.locator('select').selectOption('qa')
      await modal.locator('[type=date]').fill(y+'-01-01')
    }
    await openCredit()
    const days = modal.locator('[type=number]').last()
    for (const v of ['0','-1','1.5','367']) {
      await days.fill(v)
      assert.ok(await submit.isDisabled())
    }
    await days.fill('1')
    await modal.getByText('53 → 54').waitFor()
    await shot('credit')
    await submit.click()
    await closed()
    await go('leaves')
    await p.locator('details summary').click()
    await p.getByText('+1 · 53 → 54').waitFor()
    await openCredit()
    assert.ok(await submit.isDisabled())
    await p.keyboard.press('Escape')
    await closed()
    await button(t.leaves.addTitle).click()
    await modal.locator('form button').first().click()
    await modal.getByText('Demo Employee',{exact:true}).click()
    await modal.locator('[type=date]').first().fill(y+'-01-02')
    await modal.locator('[type=date]').last().fill(y+'-12-31')
    await modal.locator('[role=status]').waitFor()
    await modal.locator('.text-danger').first().waitFor()
    await modal.locator('[type=date]').first().fill(y+'-12-31')
    await modal.locator('[type=date]').last().fill(y+'-01-01')
    await submit.click()
    await modal.locator('[role=alert]').waitFor()
    await p.keyboard.press('Escape')
    await closed()
    await go('dashboard')
    const cards = p.locator('main .card')
    await cards.nth(2).getByText('127',{exact:true}).waitFor()
    if (!mobile) await cards.first().hover()
    await shot('dashboard')
    assert.equal(await cards.count(),6)
    if (!mobile) assert.match(await cards.first().evaluate(el=>['::after','::before'].map(s=>getComputedStyle(el,s).backgroundImage).join()),/gradient/)
    await go('reports')
    await p.locator('main select').selectOption('qa')
    const dates = p.locator('main input[type=date]')
    assert.equal(await dates.first().inputValue(),y+'-01-01')
    assert.equal(await dates.last().inputValue(),y+'-12-31')
    assert.deepEqual(await p.locator('main table').first().locator('tbody td').allTextContents(),[y,21,1,22,52,74,20,54].map(String))
    await shot('reports')
    const files = async name => {
      for (const ext of ['pdf','xlsx']) {
        const [download] = await Promise.all([p.waitForEvent('download'),p.locator('main button').filter({hasText:ext==='pdf'?'PDF':'Excel'}).click()])
        await download.saveAs('../qa/final-'+lang+'-'+name+'.'+ext)
      }
    }
    await files('annual')
    await p.locator('main input[type=number]').fill(String(y-1))
    assert.equal(await dates.first().inputValue(),(y-1)+'-01-01')
    assert.equal(await dates.last().inputValue(),(y-1)+'-12-31')
    await dates.first().fill((y-1)+'-12-30')
    await dates.last().fill(y+'-01-03')
    await files('cross')
    await p.locator('main select').selectOption({index:1})
    await files('empty')
    assert.deepEqual(errors,[])
    console.log('PASS',width,height,lang,theme,y)
    await p.close()
  }
} finally {
  await browser.close()
  server.httpServer.close()
}
