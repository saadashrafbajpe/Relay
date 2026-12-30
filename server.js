// A single process owns the rooms. No disk writes or external services.
const http = require('node:http'), fs = require('node:fs'), os = require('node:os')
const {randomBytes, randomInt} = require('node:crypto')
const QR = require('./vendor/QRCode')
const rooms = new Map()
const MB = 1024*1024
const port = Number(process.env.PORT || 8787)
function addresses(){
  if(process.env.RELAY_IP) return ["http://"+process.env.RELAY_IP+":"+port]
  try{return Object.values(os.networkInterfaces()).flat()
  .filter(i => i.family==='IPv4' && !i.internal).map(i=>'http://'+i.address+':'+port)
  }catch{return []}
}
const clean = (v,n) => typeof v==='string' ? v.trim().slice(0,n) : ''
function check(ok,message='Invalid request',status=400){
  if(!ok) throw Object.assign(new Error(message),{status})
}
function qr(value){
  const q=new QR(-1,0)
  q.addData(value)
  q.make()
  const size=q.modules.length+8
  let path=''
  q.modules.forEach((row,y)=>row.forEach((on,x)=>{if(on) path+='M'+(x+4)+' '+(y+4)+'h1v1h-1z'}))
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+size+' '+size+'" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path d="'+path+'"/></svg>'
}
function sweep(){
  for(const [code,r] of rooms){
    if(Date.now()-r.active>2*3600000) rooms.delete(code)
    for(const [token,m] of r.members) if(Date.now()-m.last>2*3600000) r.members.delete(token)
  }
}
setInterval(sweep,60000).unref()
const server=http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'")
  function send(value,type='application/json'){
    res.setHeader('Content-Type',type)
    res.end(type==='application/json'?JSON.stringify(value):value)
  }
  try{
    const {pathname:p,searchParams:s}=new URL(req.url,'http://localhost')
    if(req.method==='GET'){
      const file=new Map([['/',['index.html','text/html']],['/app.js',['app.js','text/javascript']],['/style.css',['style.css','text/css']],['/hills.svg',['hills.svg','image/svg+xml']]]).get(p)
      check(file,'Missing page',404)
      return send(fs.readFileSync(__dirname+'/public/'+file[0]),file[1])
    }
    check(req.method==='POST' && req.headers['x-relay']==='1')
    if(req.headers.origin) check(req.headers.origin==='http://'+req.headers.host,'Origin rejected',403)
    const limit=p==='/upload'?10*MB:16384
    check(Number(req.headers['content-length'])<=limit,'Payload too large',413)
    const parts=[]
    let size=0
    for await(const part of req){size+=part.length;check(size<=limit);parts.push(part)}
    const body=Buffer.concat(parts)
    let b={}
    if(p!=='/upload') {try{b=JSON.parse(body)}catch{check(false)}}
    let code=clean(b.code||s.get('code'),8).toUpperCase()
    if(p==='/create'||p==='/join'){
      const name=clean(b.name,28)
      check(name,'Enter your name')
      if(p==='/create'){
        const title=clean(b.title,40)
        check(title,'Enter a team name')
        check(rooms.size<20,'Host room limit reached')
        do{code=Array.from({length:8},()=> 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[randomInt(32)]).join('')}while(rooms.has(code))
        rooms.set(code,{title,members:new Map(),items:[],files:new Map(),seq:0,active:Date.now()})
      }
      const r=rooms.get(code)
      check(r,'Room unavailable. Check your host and code.',404)
      check(r.members.size<60,'Room full')
      const token=randomBytes(24).toString('hex')
      r.members.set(token,{name,last:Date.now(),id:randomBytes(6).toString('hex')})
      return send({code,token})
    }
    const r=rooms.get(code), token=req.headers['x-session'], m=r?.members.get(token)
    check(m,'Session expired. Please join again.',401)
    r.active=m.last=Date.now()
    if(p==='/leave'){r.members.delete(token);return send({})}
    if(p==='/invite'){
      const urls=addresses()
      const base=urls.includes(b.base)?b.base:urls[0]
      check(base,'Connect the laptop to a local network first.')
      const url=base+'/#'+code
      return send({urls,url,svg:qr(url)})
    }
    if(p==='/ack'){
      const update=r.items.find(i=>i.id===b.id && i.update)
      check(update,'Update unavailable')
      if(!update.seen.some(v=>v.id===m.id))update.seen.push({id:m.id,name:m.name})
      return send({})
    }
    if(p==='/state')return send({seen:r.items.filter(i=>i.update && i.seen.length).map(i=>[i.id,i.seen]),title:r.title,me:m.id,people:[...r.members.values()].filter(v=>Date.now()-v.last<12000),
      items:r.items.filter(i=>i.id>Number(b.after||0)),first:r.items[0]?.id})
    if(p==='/download'){
      const data=r.files.get(b.id)
      check(data,'File no longer available',404)
      res.setHeader('Content-Disposition','attachment')
      return send(data,'application/octet-stream')
    }
    const item={id:r.seq+1,name:m.name,author:m.id,time:Date.now()}
    if(p==='/upload'){
      const file=clean(s.get('name'),120).replace(/[\\/\x00-\x1f]/g,'_')
      check(file && size,'Choose a non-empty file')
      const used=list=>list.reduce((n,v)=>n+v.length,0)
      check(used([...r.files.values()])+size<=50*MB && used([...rooms.values()].flatMap(v=>[...v.files.values()]))+size<=200*MB,'Storage full. Start a new room or ask the host for help.')
      Object.assign(item,{file,size})
      r.files.set(item.id,body)
    }else{
      check(p==='/post')
      item.text=clean(b.text,2000)
      check(item.text,'Type a message')
      item.update=b.update===true
      if(item.update)item.seen=[]
    }
    r.items.push(item)
    r.seq++
    if(r.items.length>500)r.files.delete(r.items.shift().id)
    send({id:item.id})
  }catch(e){res.statusCode=e.status||500;send({error:e.status?e.message:'Host error'})}
})
server.listen(port,'0.0.0.0',()=>console.log(['Relay is ready','http://localhost:'+port,...addresses()].join('\n')))
module.exports = server
