import {preview} from 'vite'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/tmp/chromium'})
try{
 for(const outDir of ['../fail','dist']){
 const server=await preview({build:{outDir},preview:{host:'127.0.0.1',port:4328,strictPort:true}})
 try{
 const origin='http://127.0.0.1:4328'
 const p=await browser.newPage()
 await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort())
 await p.goto(origin)
 if(outDir==='dist'){
 await p.waitForSelector('#email',{timeout:10000})
 assert.equal(await p.locator('aside').count(),0)
 await p.screenshot({path:'evidence/release.png'})
 }else{
 await p.waitForSelector('[role=alert]',{timeout:8000})
 assert.equal(await p.locator('#email,aside').count(),0)
 }
 console.log(outDir,'PASS')
 await p.close()
 }finally{await server.httpServer.close()}
 }
}finally{await browser.close()}
