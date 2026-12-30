'use strict'
const {spawn} = require('node:child_process')
const fs = require('node:fs')
const server = require('./server')
const url = 'http://127.0.0.1:' + Number(process.env.PORT || 8787)

function openBrowser(){
  const [program,...args] = process.platform==='win32'
    ? ['cmd.exe','/d','/c','start','',url]
    : [process.platform==='darwin'?'open':'xdg-open',url]
  const fallback=()=>console.log('Open this address in your browser: '+url)
  const child=spawn(program,args,{stdio:'ignore',windowsHide:true})
  child.once('error',fallback)
  child.once('exit',code=>{if(code)fallback()})
}

server.once('listening',()=>{
  console.log('\nKeep this window open while your team uses Relay.')
  console.log('To stop hosting, press Ctrl+C. This clears all rooms.\n')
  openBrowser()
})
server.once('error',async err=>{
  if(err.code==='EADDRINUSE'){
    try{
      const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(2000)})
      if(response.ok && await response.text()===fs.readFileSync(__dirname+'/public/index.html','utf8')){
        console.log('Opening the existing Relay host.')
        openBrowser()
        return
      }
    }catch{}
    console.error('Another app is using Relay’s port. Close that app and try again.')
  }else console.error('Relay could not start:',err.message)
  process.exitCode=1
})
