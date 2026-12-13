import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dateKey, range, shiftPeriod, filterEntries, validDiary, type Entry } from './diary.ts'
test('weeks start on Monday, including across year boundary',()=>{
 const {start,end}=range('2027-01-03','week')
 assert.equal(dateKey(start),'2026-12-28'); assert.equal(dateKey(end),'2027-01-04')
})
test('month navigation does not skip February on the 31st',()=>{
 assert.equal(shiftPeriod('2027-01-31','month',1),'2027-02-01')
 assert.equal(dateKey(range('2028-02-29','month').end),'2028-03-01')
})
test('local day boundaries and combined events respect filters',()=>{
 const entry: Entry={id:'e',personId:'p',kind:'both',at:new Date(2026,11,13,23,59).toISOString(),note:'',bristol:null,discomfort:false}
 assert.equal(filterEntries([entry],'2026-12-13','day','p','urine').length,1)
 assert.equal(filterEntries([entry],'2026-12-14','day').length,0)
 assert.equal(filterEntries([entry],'2026-12-13','day','other').length,0)
 assert.equal(filterEntries([entry],'2026-12-13','day','p','stool').length,1)
})
test('reject corrupted storage, dangling references and duplicate IDs',()=>{
 const person={id:'p',name:'Я',color:'#7870d7',archived:false}
 const entry: Entry={id:'e',personId:'p',kind:'urine',at:new Date().toISOString(),note:'',bristol:null,discomfort:false}
 const diary={version:1,people:[person],entries:[entry]}
 assert.equal(validDiary(diary),true)
 assert.equal(validDiary({...diary,people:[person,person]}),false)
 assert.equal(validDiary({...diary,entries:[{...entry,personId:'missing'}]}),false)
 assert.equal(validDiary({...diary,entries:[{...entry,bristol:8}]}),false)
 assert.equal(validDiary({...diary,entries:[entry,entry]}),false)
 assert.equal(validDiary(null),false)
})
