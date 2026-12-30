// Run in an isolated process with a loopback invite address.
const assert=require('node:assert/strict')
process.env.RELAY_IP='127.0.0.1'
process.env.PORT='18787'
require('./server')
async function call(route,user={},data={},raw,status=200){
 const res=await fetch('http://127.0.0.1:18787/'+route,{method:'POST',headers:{'x-relay':'1','x-session':user.token||''},body:raw||JSON.stringify({code:user.code,...data})})
 assert.equal(res.status,status,route)
 return status===200&&route==='download'?Buffer.from(await res.arrayBuffer()):res.json()
}
async function test(){
 const a=await call('create',{}, {title:'Rocket',name:'A'})
 const b=await call('join',{}, {code:a.code,name:'B'})
 const c=await call('create',{}, {title:'Other',name:'C'})
 const invite=await call('invite',a)
 assert.ok(invite.svg.includes('<path')&&invite.url.endsWith('#'+a.code))
 await call('post',a,{text:'hi'})
 await call('post',b,{text:'demo in 5',update:true})
 const state=await call('state',a)
 assert.equal(state.people.length,2)
 assert.equal(state.items[1].update,true)
 assert.equal((await call('state',b,{after:1})).items.length,1)
 await call('ack',a,{id:2})
 await call('ack',a,{id:2})
 assert.equal((await call('state',b,{after:2})).seen[0][1].length,1)
 const bytes=Buffer.from([0,255,45,189])
 const {id}=await call('upload?name=test.bin&code='+a.code,a,{},bytes)
 assert.deepEqual(await call('download',b,{id}),bytes)
 await call('download',c,{id},null,404)
 await call('download',c,{id,code:a.code},null,401)
 await call('leave',b)
 await call('state',b,{},null,401)
 assert.equal((await call('state',a)).people.length,1)
 console.log('PASS: invite, two sessions, chat, update, delta sync, file round trip, isolation and leave')
}
test().then(()=>process.exit(0)).catch(e=>{console.error(e);process.exit(1)})
