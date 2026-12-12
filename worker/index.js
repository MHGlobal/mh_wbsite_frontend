const json=(value,status=200)=>Response.json(value,{status,headers:{'cache-control':'private, no-store'}})
function check(ok,status=400){if(!ok)throw new Response(null,{status})}
const clean=(s,max=150,min=1)=>{check(typeof s==='string'&&s.trim().length>=min&&s.length<=max);return s.trim()}
const hex=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),n=>n.toString(16).padStart(2,'0')).join('')
const uuid=s=>{check(/^[0-9a-f-]{36}$/.test(s));return s}
async function api(req,db,path){
 const now=new Date().toISOString(),today=new Date(Date.now()+7200000).toISOString().slice(0,10)
 const q=(sql,...args)=>args.length?db.prepare(sql).bind(...args):db.prepare(sql)
 const list=async(...args)=>(await q(...args).all()).results
 const get=req.method==='GET'
 if(get&&path==='offers')return json(await list("SELECT id,pt,eng,dp,de,until FROM campaigns WHERE status='live' AND until>=? ORDER BY until",today))
 const uid=req.headers.get('oai-authenticated-user-id'),email=(req.headers.get('oai-authenticated-user-email')||'').trim().toLowerCase()
 let input={}
 if(!get){
  check(req.method==='POST'&&req.headers.get('content-type')==='application/json'&&req.headers.get('x-mh')==='1',403)
  const origin=req.headers.get('origin')
  check(!origin||new URL(origin).host===new URL(req.url).host,403)
  let raw=await req.text();check(raw.length<15000,413)
  try{input=JSON.parse(raw)}catch{check(false)}
  check(input&&typeof input==='object')
 }
 if(!get&&path==='request'){
  const id=uuid(input.id),phone=clean(input.phone,16),name=clean(input.name,100),service=clean(input.service,100),body=clean(input.body,5500)
  check(/^\+[1-9]\d{7,14}$/.test(phone))
  if(await q('SELECT id FROM requests WHERE id=?',id).first())return json({id})
  await db.batch([q('INSERT INTO clients VALUES(?,?,?) ON CONFLICT(phone) DO UPDATE SET updated=excluded.updated',phone,name,now),
  q('INSERT INTO requests(id,created,phone,service,body) VALUES(?,?,?,?,?)',id,now,phone,service,body),
  q('INSERT INTO history(request_id,at,actor,note) VALUES(?,?,?,?)',id,now,'Website','Pedido recebido · '+name)])
  return json({id},201)
 }
 check(uid&&email,401)
 const owner=await hex(email)===OWNER
 if(owner)await q("INSERT OR IGNORE INTO staff VALUES(?,?,'admin')",email,uid).run()
 let staff=await q("SELECT * FROM staff WHERE email=? AND role!='disabled'",email).first()
 check(staff,403)
 if(!staff.uid){await q('UPDATE staff SET uid=? WHERE email=? AND uid IS NULL',uid,email).run();staff=await q('SELECT * FROM staff WHERE email=?',email).first()}
 check(staff.uid===uid,403)
 const admin=staff.role==='admin',sales=admin||staff.role==='consultant',marketing=admin||staff.role==='marketing'
 if(get&&path==='dashboard'){
  let data={email,role:staff.role,owner}
  if(admin)data.people=await list('SELECT email,role FROM staff ORDER BY email')
  if(sales){
   data.requests=await list("SELECT r.*,c.name FROM requests r JOIN clients c USING(phone) "+(admin?'':"WHERE r.agent=? OR r.agent='' ")+"ORDER BY created DESC",...(admin?[]:[email]))
   data.history=await list("SELECT h.* FROM history h JOIN requests r ON r.id=h.request_id "+(admin?'':"WHERE r.agent=? OR r.agent='' ")+"ORDER BY h.id DESC",...(admin?[]:[email]))
  }
  if(marketing)data.offers=await list('SELECT * FROM campaigns ORDER BY until DESC')
  return json(data)
 }
 check(!get,405)
 if(path==='staff'){
  check(owner,403)
  let target=clean(input.email,200).toLowerCase()
  check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)&&target!==email&&['consultant','marketing','admin','disabled'].includes(input.role))
  const ops=[q('INSERT INTO staff(email,role) VALUES(?,?) ON CONFLICT(email) DO UPDATE SET role=excluded.role',target,input.role)]
  if(!['consultant','admin'].includes(input.role))ops.push(q("UPDATE requests SET agent='',version=version+1 WHERE agent=?",target))
  await db.batch(ops)
 }else if(path==='update'){
  check(sales,403)
  let id=uuid(input.id),r=await q('SELECT * FROM requests WHERE id=?',id).first()
  check(r&&(admin||!r.agent||r.agent===email),403)
  const agent=admin?clean(input.agent,200,0):email,state=input.state,note=clean(input.note,800,0)
  check(Number.isInteger(state)&&state>=0&&state<=4)
  if(agent)check(await q("SELECT email FROM staff WHERE email=? AND role IN ('consultant','admin')",agent).first())
  check(input.version===r.version,409)
  const log=['Novo','Em análise','Cotado','Confirmado','Encerrado'][state]+' · '+(agent||'Sem atribuição')+(note?' — '+note:'')
  const result=await db.batch([q('INSERT INTO history(request_id,at,actor,note) SELECT id,?,?,? FROM requests WHERE id=? AND version=?',now,email,log,id,r.version),q('UPDATE requests SET state=?,agent=?,version=version+1 WHERE id=? AND version=?',state,agent,id,r.version)])
  check(result[1].meta.changes===1,409)
 }else if(path==='campaign'){
  check(marketing,403)
  const id=uuid(input.id),status=input.status
  check(['draft','review','live','archived'].includes(status))
  const old=await q('SELECT * FROM campaigns WHERE id=?',id).first()
  check(admin||(['draft','review'].includes(status)&&(!old||['draft','review'].includes(old.status))),403)
  const until=clean(input.until,10)
  check(/^\d{4}-\d\d-\d\d$/.test(until)&&Number.isFinite(Date.parse(until))&&new Date(until).toISOString().slice(0,10)===until&&(status!=='live'||until>=today))
  let fields=[clean(input.pt,100),clean(input.eng,100),clean(input.dp,550),clean(input.de,550),until,status]
  if(old){check(input.version===old.version,409);const res=await q('UPDATE campaigns SET pt=?,eng=?,dp=?,de=?,until=?,status=?,version=version+1 WHERE id=? AND version=?',...fields,id,old.version).run();check(res.meta.changes===1,409)}
  else await q('INSERT INTO campaigns(id,pt,eng,dp,de,until,status,author) VALUES(?,?,?,?,?,?,?,?)',id,...fields,email).run()
 }else check(false,404)
 return json({ok:true})
}
export default {async fetch(req,env){
 try{
 const path=decodeURIComponent(new URL(req.url).pathname)
 if(path.startsWith('/api/'))return await api(req,env.DB,path.slice(5))
 if(path==='/'||path==='/index.html')return new Response(PAGE,{headers:{'content-type':'text/html;charset=utf-8','cache-control':'no-store','referrer-policy':'no-referrer'}})
 if(Object.hasOwn(ASSETS,path))return new Response(Uint8Array.from(atob(ASSETS[path]),c=>c.charCodeAt(0)),{headers:{'content-type':'image/'+(path.endsWith('.jpg')?'jpeg':path.split('.').pop()),'cache-control':'private,max-age=86400'}})
 return json({},404)
 }catch(err){return json({error:true},err instanceof Response?err.status:500)}
}}
