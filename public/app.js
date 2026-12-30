'use strict'
const $=id=>document.getElementById(id)
const icons={
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 0-1 2M12 17h.01',
 wifi:'M2 8q10-9 20 0M5.5 12q6.5-6 13 0M9 16q3-3 6 0M12 20h.01',
 arrow:'M4 12h16m-7-7 7 7-7 7',plus:'M12 4v16M4 12h16',
 clip:'M21 11 12 20A6 6 0 0 1 3 11l9-9a4 4 0 0 1 6 6l-9 9a2 2 0 0 1-3-3l8-8',
 send:'M21 3 3 10l8 3 3 8zM11 13 21 3'
}
document.querySelectorAll('i').forEach(i=>i.innerHTML='<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[i.dataset.icon]+'"/></svg>')
let session=JSON.parse(sessionStorage.getItem('relay')||'null')
let joining=false,items=[],tab=0,me,timer,busy=false
const tabs=[...document.querySelectorAll('nav button')]
function warn(e){
 clearTimeout(timer)
 $('error').textContent=e.message
 $('error').hidden=false
 timer=setTimeout(()=>$('error').hidden=true,5000)
}
async function api(path,data={},file){
 const res=await fetch('/'+path,{method:'POST',headers:{'x-relay':'1','x-session':session?.token||''},
 body:file||JSON.stringify({code:session?.code,...data}),signal:AbortSignal.timeout(file||path==='download'?90000:6000)})
 if(!res.ok){
   const {error}=await res.json()
   if(res.status===401){sessionStorage.removeItem('relay');location.reload()}
   throw Error(error)
 }
 return path==='download'?res.blob():res.json()
}
function mode(join){
 joining=join
 $('join').classList.toggle('selected',join)
 $('create').classList.toggle('selected',!join)
 $('action').textContent=join?'Join room':'Create room'
 $('label').textContent=join?'Room code':'Team name'
 $('team').placeholder=join?'8-character invite code':'e.g. Pixel Pioneers'
 $('team').maxLength=join?8:40
 $('team').value=join?location.hash.slice(1,9):''
}
$('create').onclick=()=>mode(false)
$('join').onclick=()=>mode(true)
$('login').onsubmit=async e=>{
 e.preventDefault()
 const btn=$('login').querySelector('.primary')
 btn.disabled=true
 try{
   const value=$('team').value
   session=await api(joining?'join':'create',{name:$('nickname').value,title:value,code:value})
   sessionStorage.setItem('relay',JSON.stringify(session))
   history.replaceState(null,'','/')
   enter()
 }catch(err){warn(err)}finally{btn.disabled=false}
}
function enter(){
 $('room').hidden=false
 $('home').hidden=true
 $('code').textContent=session.code
 $('status').textContent='Connecting…'
 sync()
 setInterval(sync,1500)
}
async function sync(){
 if(busy)return
 busy=true
 try{
   const state=await api('state',{after:items.at(-1)?.id||0})
   $('status').textContent='● Connected locally'
   $('title').textContent=state.title
   me=state.me
   $('count').textContent=state.people.length+' online'
   $('people').replaceChildren(...state.people.map(m=>element('div',m.name+(m.id===me?' (you)':''))))
   const seen=new Map(state.seen)
   const changed=items.some(i=>seen.has(i.id)&&seen.get(i.id).length!==i.seen.length)
   if(state.items.length||!items.length||changed){
     for(const i of items)if(seen.has(i.id))i.seen=seen.get(i.id)
     items=items.concat(state.items).filter(i=>i.id>=state.first)
     render()
   }
 }catch{$('status').textContent='Reconnecting…'}
 finally{busy=false}
}
function element(tag,value){
 const node=document.createElement(tag)
 node.textContent=value
 return node
}
function render(force=false){
 const feed=$('feed'),end=feed.scrollHeight-feed.scrollTop-feed.clientHeight<70
 const list=items.filter(i=>tab===0||(tab===1?i.update:i.file))
 feed.replaceChildren(...list.map(i=>{
   const row=element('article','')
   if(i.update)row.className='announcement'
   const name=element('small',(i.update?'UPDATE · ':'')+i.name+(i.author===me?' (you)':''))
   name.append(element('time',new Date(i.time).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})))
   row.append(name)
   if(i.file){
     const btn=element('button','↓ '+i.file+' · '+Math.ceil(i.size/1024)+' KiB')
     btn.onclick=async()=>{
       try{
         const a=document.createElement('a')
         a.href=URL.createObjectURL(await api('download',{id:i.id}))
         a.download=i.file
         a.click()
         setTimeout(()=>URL.revokeObjectURL(a.href),60000)
       }catch(err){warn(err)}
     }
     row.append(btn)
   }else row.append(i.text)
   if(i.update){
     const done=i.seen.some(v=>v.id===me)
     const ack=element('button',done?'✓ Acknowledged':'Got it')
     ack.disabled=done
     ack.onclick=async()=>{try{await api('ack',{id:i.id});await sync()}catch(err){warn(err)}}
     row.append(ack)
     if(i.seen.length)row.append(element('small','Confirmed by '+i.seen.map(v=>v.name).join(', ')))
   }
   return row
 }))
 if(!list.length)feed.append(element('p',['Start the conversation with your team.','Post an update here to highlight it in chat.','Attach a file to share it with everyone.'][tab]))
 if(force||end)feed.scrollTop=feed.scrollHeight
}
tabs.forEach((button,index)=>button.onclick=()=>{
 tab=index
 tabs.forEach(b=>b.classList.toggle('selected',b===button))
 $('message').placeholder=['Message your team…','Post a team update…','Attach a file · 10 MiB max'][tab]
 $('message').disabled=tab===2
 $('compose').querySelector('.primary').hidden=tab===2
 $('attach').hidden=tab===1
 render(true)
})
$('compose').onsubmit=async e=>{
 e.preventDefault()
 const input=$('message')
 if(input.readOnly||tab===2)return
 input.readOnly=true
 try{
   await api('post',{text:input.value,update:tab===1})
   input.value=''
   await sync()
   $('feed').scrollTop=$('feed').scrollHeight
 }catch(err){warn(err)}finally{input.readOnly=false}
}
$('attach').onclick=()=>$('file').click()
$('file').onchange=async()=>{
 const f=$('file').files[0]
 if(!f)return
 $('file').value=''
 if(f.size>10485760)return warn(Error('Choose a file up to 10 MiB'))
 $('attach').disabled=true
 $('attach').firstChild.hidden=true
 $('attach').append('Sending…')
 try{
   await api('upload?code='+session.code+'&name='+encodeURIComponent(f.name),{},f)
   await sync()
 }catch(err){warn(err)}finally{
   $('attach').lastChild.remove()
   $('attach').firstChild.hidden=false
   $('attach').disabled=false
 }
}
$('leave').onclick=async()=>{
 try{await api('leave')}catch{}
 sessionStorage.removeItem('relay')
 location.replace('/')
}
function modal(invite){
 $('sharing').hidden=!invite
 $('instructions').hidden=invite
 $('modal').showModal()
}
$('guide').onclick=()=>modal(false)
$('close').onclick=()=>$('modal').close()
async function invite(base){
 try{
   const {url,urls,svg}=await api('invite',{base})
   $('network').replaceChildren(...urls.map(u=>new Option(u,u)))
   $('network').value=url.split('/#')[0]
   $('network').hidden=urls.length===1
   $('link').value=url
   $('qr').innerHTML=svg
   $('copy').textContent='Copy invite link'
   modal(true)
 }catch(err){$('modal').close();warn(err)}
}
$('invite').onclick=()=>invite(location.origin)
$('network').onchange=e=>invite(e.target.value)
$('copy').onclick=()=>{
 $('link').select()
 $('copy').textContent=document.execCommand('copy')?'Copied!':'Select and copy the link above'
}
if(location.hash && session?.code!==location.hash.slice(1))mode(true)
else if(session)enter()

window.addEventListener('hashchange',()=>{if(!session)mode(true)})
