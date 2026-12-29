const {spawn}=require('node:child_process')
const assert=require('node:assert/strict')
const {once}=require('node:events')
const {chromium}=require('playwright')
async function run(){
 const ctx=await chromium.launchPersistentContext('',{channel:'chrome',headless:true,ignoreDefaultArgs:['--disable-extensions'],args:['--enable-unsafe-extension-debugging']})
 let proc
 try{
  const cdp=await ctx.browser().newBrowserCDPSession()
  const {id}=await cdp.send('Extensions.loadUnpacked',{path:require('node:path').resolve('extension')})
  proc=spawn(process.execPath,['server/start.mjs'],{env:{...process.env,EXTENSION_ID:id,SIGN_SPEAK_API_KEY:'',FREE_LIVE_CONFIRMED:'no'},stdio:['ignore','pipe','inherit']})
  await Promise.race([once(proc.stdout,'data'),once(proc,'exit').then(()=>{throw Error('Broker port occupied')})])
  const url='http://127.0.0.1:8791/session'
  const response=await fetch(url,{method:'POST',headers:{Origin:'https://muse.ai'}})
  assert.equal(response.status,403)
  const p=await ctx.newPage()
  await p.goto('chrome-extension://'+id+'/call.html')
  await p.getByText('Unavailable',{exact:true}).waitFor({timeout:4000})
  const result=await p.evaluate(async url=>{const r=await fetch(url,{method:'POST'});return [r.status,(await r.json()).error]},url)
  assert.equal(result[0],403)
  assert.match(result[1],/Configure the broker API key/)
  console.log('Unsupported tab, origin restriction and zero-cost default OK')
  const exited=once(proc,'exit')
  proc.kill()
  await exited
  proc=spawn(process.execPath,['--input-type=module','-e',`
    globalThis.fetch=async(url,options)=> {
      if(options.headers.Authorization!=='Bearer mock') throw Error('missing mock auth')
      if(url.endsWith('/translations')){
        const input=JSON.parse(options.body).input
        if(input.mime_type!=='video/mp4'||Buffer.from(input.data,'base64').toString('ascii',4,8)!=='ftyp') throw Error('bad encode')
        return Response.json({id:'slrtx_mock',status:'queued'})
      }
      if(url.endsWith('/slrtx_mock'))return Response.json({status:'completed',text:'Batch fixture'})
      await new Promise(resolve=>setTimeout(resolve,150))
      return Response.json({client_secret:{value:'s8k_cs_mock'},ice_servers:[]})
    }
    await import('./server/start.mjs')
  `],{env:{...process.env,EXTENSION_ID:id,SIGN_SPEAK_API_KEY:'mock',FREE_LIVE_CONFIRMED:'yes',FREE_BATCH_CONFIRMED:'yes'},stdio:['ignore','pipe','inherit']})
  await Promise.race([once(proc.stdout,'data'),once(proc,'exit').then(()=>{throw Error('Broker port occupied')})])
  const status=path=>p.evaluate(async path=>(await fetch('http://127.0.0.1:8791/'+path,{method:'POST'})).status,path)
  assert.equal(await status('health'),204)
  assert.deepEqual((await Promise.all([status('session'),status('session')])).sort(),[200,409])
  for(let i=0;i<4;i++)assert.equal(await status('session'),200)
  assert.equal(await status('batch/health'),204)
  const translated=await p.evaluate(async()=>{
    const canvas=document.createElement('canvas')
    const stream=canvas.captureStream(15)
    try{
      const {recordClip}=await import('./recorder.js')
      const video=await new Promise((onClip,onError)=>{
        const end=recordClip(stream,{onClip,onError})
        let x=0
        const frames=setInterval(()=>canvas.getContext('2d').fillRect(++x,1,80,80),60)
        setTimeout(()=>{clearInterval(frames);end(true)},600)
      })
      return (await fetch('http://127.0.0.1:8791/batch',{method:'POST',body:video})).json()
    }finally{stream.getTracks().forEach(t=>t.stop())}
  })
  assert.equal(translated.text,'Batch fixture',translated.error)
  console.log('Chrome recording, FFmpeg MP4, mocked queued job and final text OK')
  console.log('Mock Chrome health, concurrent rejection and five consecutive connections OK')
 }finally{proc?.kill();await ctx.close()}
}
run().catch(e=>{console.error(e.message);process.exitCode=1})
