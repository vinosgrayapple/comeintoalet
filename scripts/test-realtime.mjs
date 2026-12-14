// Requires Auth/Firestore emulators and VITE_FIREBASE_EMULATORS=true npm run dev -- --port 5174.
// Uses only synthetic identities in demo-rhythm; never production Google credentials.
import { chromium, expect } from '@playwright/test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
const t = JSON.parse(await readFile(new URL('../src/locales/uk.json',import.meta.url),'utf8'))
const browser = await chromium.launch({args:['--no-sandbox']})
const url = 'http://localhost:5174'
const run = crypto.randomUUID()
async function session(width, subject) {
 const context = await browser.newContext({viewport:{width,height:900},timezoneId:'Europe/Kyiv'})
 const page = await context.newPage()
 await page.goto(url)
 await page.getByRole('heading',{name:t.headline}).waitFor()
 const uid = await page.evaluate(async subject => {
  const {auth} = await import('/src/services/firebase.ts')
  if(auth.app.options.projectId !== 'demo-rhythm') throw Error('Refusing production authentication')
  const {signInWithCredential,GoogleAuthProvider} = await import('/node_modules/.vite/deps/firebase_auth.js')
  const result = await signInWithCredential(auth,GoogleAuthProvider.credential(JSON.stringify({sub:subject,email:`${subject}@example.test`,email_verified:true,name:'QA Test'})))
  return result.user.uid
 },subject)
 await expect(page.locator('.storage-status')).toHaveText(t.sync_synced)
 return {context,page,uid}
}
async function add(page,note) {
 await page.getByRole('button',{name:t.newEntry,exact:true}).click()
 await page.getByLabel(t.note).fill(note)
 await page.getByRole('button',{name:t.saveEntry,exact:true}).click()
 await expect(page.getByText(note,{exact:true})).toBeVisible()
}
try {
 const phone = await session(390,`shared-${run}`)
 const pc = await session(1440,`shared-${run}`)
 assert.equal(phone.uid,pc.uid)
 const phoneNav = await phone.page.locator('.topbar').boundingBox()
 const phoneBrand = await phone.page.locator('.brand').boundingBox()
 assert.ok(phoneNav.y + phoneNav.height <= phoneBrand.y,'mobile controls precede logo')
 assert.ok(await phone.page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),'no mobile overflow')
 const desktopNav = await pc.page.locator('.topbar').boundingBox()
 assert.ok(desktopNav.x >= 200 && desktopNav.y === 0,'desktop navigation preserved')
 await add(phone.page,'QA_TEST_phone')
 await expect(pc.page.getByText('QA_TEST_phone',{exact:true})).toBeVisible()
 await add(pc.page,'QA_TEST_computer')
 await expect(phone.page.getByText('QA_TEST_computer',{exact:true})).toBeVisible()
 await pc.page.getByText('QA_TEST_phone',{exact:true}).click()
 await pc.page.getByLabel(t.note).fill('QA_TEST_edited_on_pc')
 await pc.page.getByRole('button',{name:t.saveEntry,exact:true}).click()
 await expect(phone.page.getByText('QA_TEST_edited_on_pc',{exact:true})).toBeVisible()
 await phone.context.setOffline(true)
 await add(phone.page,'QA_TEST_offline')
 await expect(phone.page.locator('.storage-status')).toHaveText(t.sync_pending)
 assert.equal(await pc.page.getByText('QA_TEST_offline',{exact:true}).count(),0)
 assert.equal(await phone.page.evaluate(uid=>JSON.parse(localStorage.getItem(`rhythm-account-v1:${uid}`)).queue.length,phone.uid),1)
 await phone.context.setOffline(false)
 await expect(pc.page.getByText('QA_TEST_offline',{exact:true})).toBeVisible({timeout:20000})
 await expect(phone.page.locator('.storage-status')).toHaveText(t.sync_synced)
 await pc.page.getByText('QA_TEST_computer',{exact:true}).click()
 await pc.page.getByRole('button',{name:t.delete,exact:true}).click()
 await pc.page.getByRole('button',{name:t.yesDelete,exact:true}).click()
 await expect(phone.page.getByText('QA_TEST_computer',{exact:true})).toHaveCount(0)
 await pc.page.getByRole('button',{name:t.addPerson,exact:true}).click()
 await pc.page.getByLabel(t.name,{exact:true}).fill('QA_TEST_person')
 await pc.page.getByRole('dialog').getByRole('button',{name:t.addPerson,exact:true}).click()
 await expect(phone.page.locator('.profile-row').filter({hasText:'QA_TEST_person'})).toBeVisible()
 const stranger = await session(390,`other-${run}`)
 assert.notEqual(stranger.uid,pc.uid)
 assert.equal(await stranger.page.locator('.entry-row').count(),0)
 await phone.page.screenshot({path:'/tmp/rhythm-header-mobile.png'})
 await pc.page.getByRole('button',{name:t.close,exact:true}).click()
 await pc.page.screenshot({path:'/tmp/rhythm-header-desktop.png'})
 console.log('PASS: two isolated browser sessions, phone→PC, PC→phone, edit, delete, people, offline queue→reconnect, account isolation, mobile/desktop layout; no reloads.')
} finally { await browser.close() }
