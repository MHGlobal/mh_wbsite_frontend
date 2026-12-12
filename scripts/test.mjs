import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const owner=createHash('sha256').update('owner@example.org').digest('hex')
const code=readFileSync('worker/index.js','utf8')+'\nconst OWNER="'+owner+'";'
const api=(await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))).default
const sql=new DatabaseSync(':memory:')
sql.exec(readFileSync('drizzle/0000_crm.sql','utf8'))
const DB={prepare(s){const p=sql.prepare(s);let params=[];return{bind(...x){params=x;return this},first(){return p.get(...params)},all(){return{results:p.all(...params)}},run(){return{meta:p.run(...params)}}}},batch(items){return items.map(x=>x.run())}}
async function hit(user,path,data,expected=200){
 const req=new Request('https://example.org/api/'+path,{method:data?'POST':'GET',headers:{'content-type':'application/json','x-mh':'1',origin:'https://example.org',...(user?{'oai-authenticated-user-id':'u-'+user,'oai-authenticated-user-email':user+'@example.org'}:{})},body:data?JSON.stringify(data):undefined})
 const res=await api.fetch(req,{DB});assert.equal(res.status,expected,user+' '+path+' '+res.status);return res.json()
}
await hit('','dashboard',null,401)
await hit('random','dashboard',null,403)
assert((await hit('owner','dashboard')).owner)
for(const [user,role] of [['sales','consultant'],['sales2','consultant'],['marketing','marketing']])await hit('owner','staff',{email:user+'@example.org',role})
const id=crypto.randomUUID(),payload={id,name:'Teste',service:'Hotel',phone:'+258000000000',body:'Teste'}
await hit('','request',payload,201)
await hit('','request',payload)
assert.equal((await hit('sales','dashboard')).requests.length,1)
assert.equal((await hit('marketing','dashboard')).requests,undefined)
const update={id,version:0,state:2,note:'orçamento'}
await hit('marketing','update',update,403)
await hit('sales','update',update)
await hit('sales','update',update,409)
assert.equal((await hit('sales2','dashboard')).requests.length,0)
assert.equal((await hit('owner','dashboard')).history.length,2)
const offer={id:crypto.randomUUID(),pt:'a',eng:'b',dp:'c',de:'d',until:'2099-01-01',status:'review'}
await hit('marketing','campaign',offer)
assert.equal((await hit('','offers')).length,0)
offer.status='live';offer.version=0
await hit('marketing','campaign',offer,403)
await hit('owner','campaign',offer)
assert.equal((await hit('','offers')).length,1)
await hit('owner','campaign',{...offer,version:1,status:'archived'})
assert.equal((await hit('','offers')).length,0)
await hit('owner','staff',{email:'sales@example.org',role:'disabled'})
await hit('sales','dashboard',null,403)
assert.equal((await hit('sales2','dashboard')).requests.length,1)
console.log('CRM integration checks passed')
