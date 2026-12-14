import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { effectScope, nextTick, shallowRef, type EffectScope } from 'vue'
import { useDiary } from '../composables/useDiary'
import { overlay, validAccount, type CloudTransport, type Mutation } from './cloudDiary'
import type { Diary, Entry } from './diary'

const scopes: EffectScope[] = []
let storage: Map<string,string>
let online = true
const person = (id: string) => ({ id, name: id, color:'#7870d7',archived:false })
const entry = (id: string, personId: string, note = ''): Entry => ({id,personId,kind:'urine',at:new Date().toISOString(),note,bristol:null,discomfort:false})
const diary = (id: string): Diary => ({version:1,people:[person(id)],entries:[entry(id+'-entry',id)]})
function deferred<T>() { let resolve!: (value:T)=>void; const promise = new Promise<T>(done=>resolve=done); return {promise,resolve} }
async function until(check: ()=>boolean) { for(let i=0;i<300;i++) { if(check()) return; await new Promise(resolve=>setTimeout(resolve,0)) }; assert.ok(check(),'condition timed out') }
function backend(initial: Record<string,Diary>) {
 const data = structuredClone(initial); const writes: {uid:string;mutation:Mutation}[] = []
 const transport: CloudTransport = { async read(uid) {return structuredClone(data[uid] || {version:1,people:[],entries:[]})},async write(uid,mutation) {writes.push({uid,mutation});data[uid]=overlay(data[uid] || {version:1,people:[],entries:[]},[mutation])} }
 return {data,writes,transport}
}
function mount(transport: CloudTransport, uid: string | null = null) {
 const account = shallowRef<{uid:string}|null>(uid ? {uid} : null)
 const scope = effectScope(); scopes.push(scope)
 const store = scope.run(()=>useDiary(account,shallowRef(true),transport))!
 return {store,account,scope}
}
beforeEach(()=>{
 storage = new Map();online = true
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(key:string)=>storage.get(key) || null,setItem:(key:string,value:string)=>storage.set(key,value)}})
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{get onLine(){return online}}})
 Object.defineProperty(globalThis,'window',{configurable:true,value:new EventTarget()})
 Object.defineProperty(globalThis,'document',{configurable:true,value:Object.assign(new EventTarget(),{visibilityState:'visible'})})
})
afterEach(()=>{for(const scope of scopes.splice(0)) scope.stop()})

test('guest format stays compatible, explicit migration merges without overwriting cloud records',async()=>{
 const guest = diary('guest');storage.set('rhythm-diary-v1',JSON.stringify(guest))
 const cloud = backend({A:diary('A'),B:diary('B')})
 const {store,account} = mount(cloud.transport)
 assert.equal(store.entries.value[0]?.personId,'guest')
 account.value={uid:'A'};await nextTick();await until(()=>store.syncStatus.value==='synced')
 assert.equal(store.entries.value[0]?.personId,'A')
 assert.equal(store.canImportGuest.value,true)
 assert.equal(store.importGuest(),true)
 await until(()=>store.syncStatus.value==='synced')
 assert.equal(cloud.data.A!.entries.length,2)
 assert.equal(storage.get('rhythm-diary-v1'),JSON.stringify(guest))
 assert.equal(store.canImportGuest.value,false)
 account.value=null;await nextTick();assert.equal(store.entries.value[0]?.personId,'guest')
 account.value={uid:'B'};await nextTick();await until(()=>store.syncStatus.value==='synced')
 assert.deepEqual(store.people.value.map(p=>p.id),['B'])
 assert.equal(cloud.data.B!.entries.length,1)
})

test('offline edits survive reopening and upload independently without losing other records',async()=>{
 const cloud = backend({A:diary('A')});const first=mount(cloud.transport,'A')
 await until(()=>first.store.syncStatus.value==='synced')
 online=false
 assert.equal(first.store.saveEntry(entry('new','A','offline')),true)
 assert.equal(first.store.removeEntry('A-entry'),true)
 assert.equal(first.store.pendingCount.value,2)
 first.scope.stop()
 const next=mount(cloud.transport,'A')
 assert.equal(next.store.entries.value[0]?.note,'offline')
 assert.equal(next.store.pendingCount.value,2)
 cloud.data.A!.entries.push(entry('other-device','A'))
 online=true;await next.store.sync()
 assert.deepEqual(cloud.data.A!.entries.map(e=>e.id).sort(),['new','other-device'])
 assert.equal(next.store.pendingCount.value,0)
})

test('switching accounts ignores a late response from the previous account',async()=>{
 const wait=deferred<Diary>();const cloud=backend({B:diary('B')})
 const {store,account}=mount({...cloud.transport,read:uid=>uid==='A' ? wait.promise : cloud.transport.read(uid)},'A')
 account.value={uid:'B'};await nextTick();await until(()=>store.syncStatus.value==='synced')
 wait.resolve(diary('A'));await nextTick();await new Promise(resolve=>setTimeout(resolve,0))
 assert.deepEqual(store.people.value.map(p=>p.id),['B'])
})

test('acknowledging an in-flight write does not discard a newer edit to the same entry',async()=>{
 const cloud=backend({A:diary('A')});let block=false;const wait=deferred<void>();let started=false
 const transport: CloudTransport={...cloud.transport,async write(uid,mutation){if(block){started=true;await wait.promise};await cloud.transport.write(uid,mutation)}}
 const {store}=mount(transport,'A');await until(()=>store.syncStatus.value==='synced')
 block=true;store.saveEntry(entry('A-entry','A','first'));await until(()=>started)
 store.saveEntry(entry('A-entry','A','second'))
 block=false;wait.resolve();await until(()=>store.syncStatus.value==='synced')
 assert.equal(cloud.data.A!.entries[0]?.note,'second')
 assert.equal(store.pendingCount.value,0)
})

test('failed local persistence cannot report an entry as saved or send it to the cloud',async()=>{
 const cloud=backend({A:diary('A')});const {store}=mount(cloud.transport,'A');await until(()=>store.syncStatus.value==='synced')
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(key:string)=>storage.get(key)||null,setItem(){throw new Error('quota')}}})
 assert.equal(store.saveEntry(entry('new','A')),false)
 assert.equal(store.error.value,'writeError')
 assert.equal(cloud.writes.length,0)
})

test('malformed guest data does not prevent opening a valid cloud account',async()=>{
 storage.set('rhythm-diary-v1','{bad-json')
 const cloud=backend({A:diary('A')});const {store}=mount(cloud.transport,'A');await until(()=>store.syncStatus.value==='synced')
 assert.equal(store.entries.value[0]?.personId,'A')
 assert.equal(store.canImportGuest.value,false)
})

test('the persisted operation queue rejects invalid paths and malformed records',()=>{
 assert.equal(validAccount({version:1,diary:diary('A'),importedGuest:false,queue:[{operationId:'o',collection:'entries',id:'../../other',value:null}]}),false)
})
test('a new account without local data creates one default person and syncs it',async()=>{
 const cloud=backend({});const {store}=mount(cloud.transport,'new-account')
 await until(()=>store.syncStatus.value==='synced')
 assert.equal(cloud.data['new-account']?.people.length,1)
 assert.equal(store.pendingCount.value,0)
 assert.equal(storage.has('rhythm-diary-v1'),false)
})
test('failed cloud writes remain queued and a retry succeeds',async()=>{
 const cloud=backend({A:diary('A')});let fail=false
 const transport: CloudTransport={...cloud.transport,async write(uid,mutation){if(fail) throw new Error('network');await cloud.transport.write(uid,mutation)}}
 const {store}=mount(transport,'A');await until(()=>store.syncStatus.value==='synced')
 fail=true;store.saveEntry(entry('new','A','retry'));await until(()=>store.syncStatus.value==='error')
 assert.equal(store.pendingCount.value,1)
 fail=false;await store.sync()
 assert.equal(store.pendingCount.value,0)
 assert.equal(cloud.data.A!.entries.find(item=>item.id==='new')?.note,'retry')
})
test('cloud subscriptions apply remote changes and avoid full-history reads for each edit',async()=>{
 const cloud=backend({A:diary('A'),B:diary('B')})
 const listeners=new Map<string,(value:Diary)=>void>()
 let reads=0;let stopped=0
 const transport: CloudTransport={
  async read(uid){reads++;return cloud.transport.read(uid)},
  async write(uid,mutation){await cloud.transport.write(uid,mutation);listeners.get(uid)?.(structuredClone(cloud.data[uid]!))},
  subscribe(uid,change){listeners.set(uid,change);queueMicrotask(()=>change(structuredClone(cloud.data[uid]!)));return()=>{listeners.delete(uid);stopped++}},
 }
 const {store,account}=mount(transport,'A');await until(()=>store.syncStatus.value==='synced')
 const initialReads=reads
 store.saveEntry(entry('new','A'));await until(()=>store.syncStatus.value==='synced')
 assert.equal(reads,initialReads)
 cloud.data.A!.entries.push(entry('remote','A'))
 listeners.get('A')?.(structuredClone(cloud.data.A!))
 assert.ok(store.entries.value.some(item=>item.id==='remote'))
 const late= listeners.get('A')!
 account.value={uid:'B'};await nextTick();await until(()=>store.syncStatus.value==='synced')
 assert.equal(stopped,1)
 late(diary('A'))
 assert.deepEqual(store.people.value.map(item=>item.id),['B'])
})
