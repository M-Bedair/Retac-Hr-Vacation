import {preview} from 'vite'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const origin='http://127.0.0.1:4311'
const server=await preview({build:{outDir:'../demo'},preview:{port:4311,host:'127.0.0.1',strictPort:true}})
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/tmp/chromium'})
try {
for(const lang of ['ar','en']) for(const theme of ['dark','light']){
 const p=await browser.newPage({viewport:{width:390,height:844},colorScheme:theme,reducedMotion:'reduce',hasTouch:true})
 p.setDefaultTimeout(8000)
 p.on('pageerror',e=>console.error(e.message))
 await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort())
 await p.addInitScript(l=>localStorage.setItem('hr-locale',l),lang)
 await p.goto(origin)
 const shot=async name=>{
   await p.waitForTimeout(200)
   const w=p.viewportSize().width
   const overflow=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('.responsive-log,.responsive-log td')].filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>[e.tagName,e.className,e.scrollWidth,e.clientWidth]))
   if(overflow.length)console.log('OVERFLOW',name,w,lang,overflow.slice(0,2))
   if([390,1366].includes(w))await p.screenshot({path:'evidence/'+[name,w,lang,theme].join('-')+'.png'})
 }
 await p.waitForSelector('#email')
 for(const [width,height] of [[1366,600],[1280,720],[1366,768],[768,900],[320,640],[390,844]]){
   await p.setViewportSize({width,height})
   await shot('login')
   const [w,h,card]=await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight,document.querySelector('.sign-in-card').offsetWidth])
   console.log('login',lang,theme,w,h,card)
   assert.equal(w,width)
   if(width!==320) assert.equal(h,height)
   if(width>1023) assert.equal(card,364)
 }
 await p.fill('#email','test@example.invalid');await p.fill('#password','test-password');await p.press('#password','Enter')
 await p.waitForSelector('main .card')
 for(const path of ['dashboard','employees','leaves','reports','calendar','settings']){
   await p.goto(origin+'/'+path)
   await p.waitForSelector('main .card')
   for(const width of [390,320,768,1366]){
     await p.setViewportSize({width,height:width>800?768:844})
     await shot(path)
     assert.ok(await p.locator('header .hr-search input').isVisible())
     if(path==='dashboard'&&width===390){
       await p.locator('header button').first().tap()
       await p.locator('aside').waitFor()
       await shot('menu')
       await p.locator('aside button').first().tap()
       await p.locator('aside').waitFor({state:'hidden'})
       await p.locator('footer').scrollIntoViewIfNeeded()
       await shot('footer')
       await p.evaluate(()=>scrollTo(0,0))
     }
   }
 }
 await p.close();console.log(lang,theme,'PASS')
}
} finally {await browser.close();server.httpServer.close()}
