import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, extname, relative } from 'node:path'
import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'

assert.ok(process.argv[2], 'Pass the dist directory of the previous native-select release as the first argument')
let root = resolve(process.argv[2])
let workerSuffix = ''
const mime = { '.html':'text/html', '.js':'application/javascript', '.css':'text/css', '.json':'application/json', '.webmanifest':'application/manifest+json', '.png':'image/png', '.svg':'image/svg+xml' }
const server = createServer(async (req,res)=>{
 try {
  const path = new URL(req.url,'http://localhost').pathname.replace(/^\/comeintoalet\//,'') || 'index.html'
  const file = resolve(root,path)
  if(relative(root,file).startsWith('..')) { res.writeHead(403); res.end(); return }
  let body = await readFile(file)
  if(path === 'sw.js') body = Buffer.concat([body,Buffer.from(workerSuffix)])
  res.writeHead(200,{'Content-Type':mime[extname(file)] || 'application/octet-stream','Cache-Control':'no-store'})
  res.end(body)
 } catch { res.writeHead(404);res.end() }
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const base = `http://127.0.0.1:${server.address().port}/comeintoalet/`
const browser = await chromium.launch({args:['--no-sandbox']})
try {
 const context = await browser.newContext()
 const page = await context.newPage()
 page.on('pageerror',error=>console.log('PAGE ERROR:',error.message))
 page.on('requestfailed',request=>console.log('FAILED:',request.url(),request.failure()?.errorText))
 await page.goto(base)
 await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
 await page.reload()
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
 assert.ok(await page.locator('select').count() > 0,'baseline must contain native selects')
 const record = JSON.stringify({version:1,people:[{id:'qa-person',name:'QA_TEST_Preserved',color:'#7870d7',archived:false}],entries:[{id:'qa-entry',personId:'qa-person',kind:'urine',at:new Date().toISOString(),note:'QA_TEST_Existing',bristol:null,discomfort:false}]})
 await page.evaluate(value=>localStorage.setItem('rhythm-diary-v1',value),record)
 await page.reload()
 await page.getByText('QA_TEST_Existing',{exact:true}).waitFor()
 root = resolve('dist')
 async function receiveUpdate() {
  return page.evaluate(async()=>{
   const registration = await navigator.serviceWorker.getRegistration()
   const previous = navigator.serviceWorker.controller
   return new Promise((resolve,reject)=>{
    const timer = setTimeout(()=>finish(new Error('Updated worker did not take control')),15000)
    function finish(error) {
     clearTimeout(timer)
     navigator.serviceWorker.removeEventListener('controllerchange',changed)
     if(error) reject(error)
     else resolve({waiting:!!registration.waiting,controllerChanged:navigator.serviceWorker.controller !== previous})
    }
    function changed() { if(navigator.serviceWorker.controller !== previous) finish() }
    navigator.serviceWorker.addEventListener('controllerchange',changed)
    registration.update().then(changed).catch(finish)
   })
  })
 }
 console.log('Update state:',await receiveUpdate())
 await page.reload()
 await page.getByRole('heading',{name:'У своєму ритмі'}).waitFor()
 console.log('Native selects after reopening:',await page.locator('select').count())
 assert.equal(await page.locator('select').count(),0,'reopening an installed old PWA must load the current UI without clearing storage')
 assert.equal(await page.evaluate(()=>localStorage.getItem('rhythm-diary-v1')),record)
 await page.getByRole('button',{name:'Нова позначка',exact:true}).click()
 await page.getByLabel('Нотатка').fill('QA_TEST_Unsaved_draft')
 workerSuffix = '\n// next release regression fixture\n'
 await receiveUpdate()
 await page.getByLabel('Нотатка').waitFor()
 assert.equal(await page.getByLabel('Нотатка').inputValue(),'QA_TEST_Unsaved_draft','worker activation must preserve open forms')
 await page.getByRole('button',{name:'Закрити',exact:true}).click()
 await page.getByRole('button',{name:'Оновити застосунок',exact:true}).click()
 await page.getByRole('heading',{name:'У своєму ритмі'}).waitFor()
 assert.equal(await page.evaluate(()=>localStorage.getItem('rhythm-diary-v1')),record)
 await context.setOffline(true)
 await page.reload()
 await page.getByText('QA_TEST_Existing',{exact:true}).waitFor()
 console.log('PASS: old installed PWA upgrades, saved data and open drafts survive, offline still works')
 await context.close()
} finally { await browser.close();server.close() }
