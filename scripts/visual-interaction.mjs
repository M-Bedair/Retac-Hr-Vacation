import {preview} from 'vite'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const server=await preview({build:{outDir:'../post-ui'},preview:{host:'127.0.0.1',port:4345,strictPort:true}})
const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/tmp/chromium'})
const origin='http://127.0.0.1:4345'
try{
for(const touch of [false,true]){
 const p=await b.newPage({viewport:touch?{width:390,height:844}:{width:1366,height:768},hasTouch:touch,reducedMotion:touch?'reduce':'no-preference'})
 await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort())
 await p.goto(origin)
 await p.fill('#email','test@example.invalid');await p.fill('#password','test-only')
 const button=p.locator('.sign-in-submit')
 if(touch){
  await p.locator('.sign-in-reveal').tap()
  await button.tap()
 }else{
  await button.hover()
  await p.waitForTimeout(1150)
  assert.equal(await p.locator('.login-spark').evaluateAll(xs=>xs.filter(e=>getComputedStyle(e).opacity==='1').length),6)
  await p.screenshot({path:'evidence/stars.png'})
  await button.click()
 }
 const card=p.locator('.dashboard-cards .card').first()
 await card.waitFor({timeout:6000})
 if(touch){
  await card.tap()
  assert.equal(await card.evaluate(e=>getComputedStyle(e,'::before').opacity),'0')
 }else{
  await p.mouse.move(1,1)
  await p.keyboard.press('Tab')
  await p.locator('.dashboard-cards [tabindex="0"]').first().focus()
  await p.waitForTimeout(950)
  assert.equal(await p.locator('.dashboard-cards .card:has(:focus-visible)').first().evaluate(e=>getComputedStyle(e,'::before').opacity), '0.5')
 }
 console.log('PASS',touch?'reduced motion touch':'stars, click and keyboard focus')
 await p.close()
}
}finally{await b.close();server.httpServer.close()}
