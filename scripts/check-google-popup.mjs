import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
const browser=await chromium.launch({args:['--no-sandbox']})
try {
 const context=await browser.newContext({viewport:{width:390,height:844},locale:'uk-UA'})
 const page=await context.newPage()
 await page.goto(process.argv[2] || 'http://localhost:4173/')
 await page.getByRole('button',{name:'Мій акаунт',exact:true}).click()
 await page.getByRole('button',{name:'Продовжити з Google',exact:true}).waitFor()
 await page.screenshot({path:'/tmp/rhythm-account-login.png'})
 const promise=page.waitForEvent('popup')
 await page.getByRole('button',{name:'Продовжити з Google',exact:true}).click()
 const popup=await promise
 await popup.waitForURL(url=>url.hostname==='accounts.google.com')
 try { await popup.getByRole('textbox').first().waitFor({timeout:15000}) } catch {
   const url=new URL(popup.url());console.log('Google screen:',url.origin+url.pathname);console.log((await popup.locator('body').innerText()).slice(0,400));await popup.screenshot({path:'/tmp/rhythm-google-popup.png'});throw new Error('Google email screen was not reached')
 }
 assert.equal(new URL(popup.url()).hostname,'accounts.google.com')
 console.log('PASS: Google sign-in opens the real Google account entry page; no password or account credentials were entered')
 await popup.close();await context.close()
} finally {await browser.close()}
