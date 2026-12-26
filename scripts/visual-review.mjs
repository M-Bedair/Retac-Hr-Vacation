import {preview} from 'vite'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const stage=process.argv[2], after=stage==='after'
const server=await preview({build:{outDir:after?'../post-ui':'../pre-ui'},preview:{host:'127.0.0.1',port:after?4340:4341,strictPort:true}})
const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/tmp/chromium'})
const origin='http://127.0.0.1:'+(after?4340:4341)
try{
for(const lang of ['ar','en'])for(const theme of ['dark','light']){
 const p=await b.newPage({colorScheme:theme})
 p.setDefaultTimeout(6000)
 await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort())
 await p.addInitScript(([l,t])=>{localStorage.setItem('hr-locale',l);localStorage.setItem('metrixa-hr:theme:v1',t)},[lang,theme])
 await p.goto(origin)
 await p.waitForSelector('#email')
 const sizes=[[390,844],[1366,768],[1920,1080],[1280,600],[320,640]]
 const shot=(name,w)=>w===320||w===1280?null:p.screenshot({path:'evidence/'+[stage,name,lang,theme,w].join('-')+'.png'})
 for(const [width,height] of sizes){
  await p.setViewportSize({width,height})
  await p.mouse.move(2,2)
  await p.waitForTimeout(450)
  let [w,h,sw,sh,fit]=await p.evaluate(()=>{let c=document.querySelector('.sign-in-card');return [c.offsetWidth,c.offsetHeight,document.documentElement.scrollWidth,document.documentElement.scrollHeight,[...document.querySelectorAll('header button,header label')].every(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight})]})
  console.log(lang,theme,width,'login',w,h,sw,sh,fit)
  if(after){assert.ok(fit&&sw===width&&sh===height);if(width>1000)assert.equal(w,364)}
  await shot('login',width)
 }
 await p.fill('#email','qa@example.invalid');await p.fill('#password','demo-password')
 await p.locator('.sign-in-reveal').click();assert.equal(await p.locator('#password').getAttribute('type'),'text')
 await p.press('#password','Enter')
 const tile=p.locator('.dashboard-cards .card').first()
 await tile.waitFor();await p.waitForTimeout(1050)
 for(const [width,height] of sizes){
  await p.setViewportSize({width,height});await p.evaluate(()=>scrollTo(0,0));await p.mouse.move(1,1);await p.waitForTimeout(450)
  let gap=async()=>Math.round((await tile.boundingBox()).y-(await p.locator('header').boundingBox()).height)
  const initial=await gap()
  await tile.hover();await p.waitForTimeout(420)
  const hover=await gap()
  console.log(lang,theme,width,'dashboard',initial,hover)
  await shot('dashboard',width)
  if(after){
    assert.equal(initial,width>=1024?24:16);assert.equal(hover,initial-4)
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await p.evaluate(()=>scrollTo(0,160));await p.waitForTimeout(250)
    assert.ok(await p.evaluate(()=>document.elementFromPoint(innerWidth/2,25).closest('header')!==null))
  }
 }
 await p.close()
}
}finally{await b.close();server.httpServer.close()}
