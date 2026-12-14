import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing'
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc } from 'firebase/firestore'
const env = await initializeTestEnvironment({projectId:'demo-rhythm',firestore:{host:'127.0.0.1',port:8080,rules:await readFile('firestore.rules','utf8')}})
try {
 await env.clearFirestore()
 const a=env.authenticatedContext('account-A').firestore()
 const b=env.authenticatedContext('account-B').firestore()
 const guest=env.unauthenticatedContext().firestore()
 const person={id:'person',name:'QA_TEST_Person',color:'#7870d7',archived:false}
 const entry={id:'entry',personId:'person',kind:'urine',at:new Date().toISOString(),note:'QA_TEST_Private',bristol:null,discomfort:false}
 await assertSucceeds(setDoc(doc(a,'users/account-A/people/person'),person))
 await assertSucceeds(setDoc(doc(a,'users/account-A/entries/entry'),entry))
 await assertSucceeds(getDoc(doc(a,'users/account-A/entries/entry')))
 const result=await assertSucceeds(getDocs(collection(a,'users/account-A/entries')))
 assert.equal(result.size,1)
 for(const db of [b,guest]) {
  await assertFails(getDoc(doc(db,'users/account-A/entries/entry')))
  await assertFails(getDocs(collection(db,'users/account-A/entries')))
  await assertFails(getDoc(doc(db,'users/account-A/people/person')))
  await assertFails(setDoc(doc(db,'users/account-A/entries/entry'),{...entry,note:'attack'}))
  await assertFails(setDoc(doc(db,'users/account-A/people/person'),{...person,name:'attack'}))
  await assertFails(deleteDoc(doc(db,'users/account-A/entries/entry')))
 }
 await assertFails(setDoc(doc(a,'users/account-A/people/person'),{...person,id:'wrong'}))
 await assertFails(setDoc(doc(a,'users/account-A/entries/entry'),{...entry,note:'x'.repeat(1001)}))
 await assertFails(setDoc(doc(a,'users/account-A/entries/entry'),{...entry,bristol:8}))
 await assertFails(setDoc(doc(a,'users/account-A/entries/entry'),{...entry,owner:'account-B'}))
 await assertSucceeds(deleteDoc(doc(a,'users/account-A/entries/entry')))
 console.log('PASS emulator: account isolation, guest denial, private reads/writes/deletes, field validation')
} finally { await env.cleanup() }
