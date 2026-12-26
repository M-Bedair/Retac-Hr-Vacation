import { createServer } from 'vite'
import { chromium } from 'playwright-core'
import { mkdtemp } from 'node:fs/promises'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {dictionaries} from '../src/i18n/translations.js'
const projectId='demo-retac-review'
const origin='http://127.0.0.1:4319'
const server=await createServer({server:{host:'127.0.0.1',port:4319,strictPort:true,hmr:false},plugins:[{
  name:'isolated-emulators', enforce:'pre', load(id) {
    if(id.endsWith('/src/lib/firebase.js')) return `
      import {initializeApp} from 'firebase/app'
      import {getAuth,connectAuthEmulator} from 'firebase/auth'
      import {getFirestore,connectFirestoreEmulator} from 'firebase/firestore'
      const app=initializeApp({projectId:'demo-retac-review',apiKey:'fake-key',appId:'fake',authDomain:'localhost'})
      export const auth=getAuth(app),db=getFirestore(app),isFirebaseConfigured=true
      connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true})
      connectFirestoreEmulator(db,'127.0.0.1',8791)
    `
  }
}]})
await server.listen()
const password=randomUUID()
async function account(email) {
  const result=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake-key',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})})
  assert.ok(result.ok)
  return (await result.json()).localId
}
async function seed(path,fields){
  assert.ok((await fetch('http://127.0.0.1:8791/v1/projects/'+projectId+'/databases/(default)/documents/'+path,{
    method:'PATCH',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:JSON.stringify({fields:Object.fromEntries(Object.entries(fields).map(([k,stringValue])=>[k,{stringValue}]))})
  })).ok)
}
const email='admin@example.invalid'
const member='profile@example.invalid'
const uid=await account(member)
await seed('accessAdmins/'+await account(email),{role:'admin'})
await seed('employees/test',{name:'Test Only',code:'QA',department:'QA',jobTitle:'Demo',status:'active',joinDate:'2020-01-01'})
const contexts=[]
async function open(dir){
 const ctx=await chromium.launchPersistentContext(dir,{executablePath:process.env.CHROME_PATH||'/tmp/chromium',args:['--disable-dev-shm-usage']})
 contexts.push(ctx)
 await ctx.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort())
 const p=await ctx.newPage()
 p.setDefaultTimeout(12000)
 p.on('pageerror',e=>console.error(e.message))
 await p.goto(origin+'/settings')
 return p
}
async function login(p,id,remember){
 await p.fill('#email',id)
 assert.equal(await p.inputValue('#password'),'')
 await p.fill('#password',password)
 const check=p.locator('form input[type=checkbox]')
 assert.equal(await check.isChecked(),false)
 if(remember)await check.check()
 await p.press('#password','Enter')
}
try {
 for(const remember of [false,true]){
  const dir=await mkdtemp('/tmp/retac-profile-')
  let p=await open(dir)
  await login(p,email,remember)
  await p.waitForSelector('header h1')
  await p.context().close()
  p=await open(dir)
  if(remember){
    await p.waitForSelector('header h1')
    const button=name=>p.getByRole('button',{name,exact:true})
    await button(dictionaries.en.settings.tabRules).click()
    const policy=p.locator('main form').first()
    await policy.locator('input').nth(1).fill('25')
    await policy.getByRole('button',{name:'Save leave rules'}).click()
    await p.getByText('Leave rules saved.').waitFor()
    await p.reload()
    await button(dictionaries.en.settings.tabRules).click()
    await p.waitForFunction(()=>document.querySelectorAll('main form input')[1]?.value==='25')
    console.log('PASS policy persisted and reloaded')
    await button(dictionaries.en.settings.tabRoles).click()
    await p.locator('main input[dir=ltr]').fill(uid)
    await p.locator('main form select').first().selectOption('test')
    await button('Link account').click()
    await button('Edit').waitFor()
    const m=await open(await mkdtemp('/tmp/retac-member-'))
    await login(m,member,false)
    await m.getByText('Test Only',{exact:true}).waitFor()
    assert.equal(await m.locator('aside').count(),0)
    await p.locator('.delete-trigger').click()
    await p.keyboard.press('Escape')
    await p.locator('dialog[open]').waitFor({state:'hidden'})
    await button('Edit').waitFor()
    await p.locator('.delete-trigger').click()
    await p.locator('dialog[open] button').nth(1).click()
    await m.locator('[role=alert]').waitFor()
    await button('Audit log').click()
    await p.getByText('delete · accounts').waitFor()
    await p.screenshot({path:'evidence/emulator-audit.png'})
    console.log('PASS linked employee, live revocation and audit')
    await p.locator('header .hr-logout').click()
    await p.waitForSelector('#email')
    await p.context().close()
    p=await open(dir)
  }
  await p.waitForSelector('#email')
  await p.context().close()
  console.log('PASS remember',remember,'reopen and logout')
 }
}finally{for(const ctx of contexts)await ctx.close();await server.close()}
