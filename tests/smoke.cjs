const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path').resolve('extension')
const fixtures={
  'muse.ai':'<input placeholder="Search"><textarea placeholder="Message"></textarea>',
  'chatgpt.com':'<div id="prompt-textarea" contenteditable="true"></div>',
  'gemini.google.com':'<rich-textarea><div class="ql-editor" contenteditable="true"></div></rich-textarea>',
  'claude.ai':'<div class="ProseMirror" contenteditable="true"></div>'
}
async function run(){
 const ctx=await chromium.launchPersistentContext('',{channel:'chrome',ignoreDefaultArgs:['--disable-extensions'],headless:true,args:[
   '--enable-unsafe-extension-debugging','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'
 ]})
 try {
  const cdp=await ctx.browser().newBrowserCDPSession()
  const {id}=await cdp.send('Extensions.loadUnpacked',{path})
  const origin='chrome-extension://'+id
  await new Promise(r=>setTimeout(r,500)); const p=await ctx.newPage()
  ctx.on('page',page=>{page.on('pageerror',e=>console.log('page error:', e.message));page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,120))})})
  await ctx.route('http://127.0.0.1:8791/**',r=>r.abort())
  await ctx.route('https://**',route=>{
    const host=new URL(route.request().url()).hostname
    if(!fixtures[host]) return route.abort()
    return route.fulfill({contentType:'text/html',body:'<style>textarea,div[contenteditable]{width:350px;min-height:50px}</style>'+fixtures[host]+'<button aria-label="Send message" data-testid="send-button" onclick="window.sent=(window.sent||0)+1">Send</button>'})
  })
  for(const [host] of Object.entries(fixtures)){
    await p.goto('https://'+host+'/')
    await p.waitForTimeout(300)
    const popup=ctx.waitForEvent('page',{timeout:5000})
    const {width,height}=p.viewportSize()
    await p.mouse.click(width-48,height-124)
    const panel=await popup
    panel.setDefaultTimeout(10000)
    await panel.waitForLoadState()
    assert.ok(panel.url().startsWith(origin))
    await panel.locator('#status').getByText('Standby').waitFor()
    const field=p.locator('textarea,[contenteditable=true]')
    const value=()=>field.evaluate(el=>(el.value??el.innerText).trim())
    await panel.fill('#draft','One & two')
    await panel.click('#insert')
    await panel.waitForFunction(()=>document.querySelector('#info').textContent.startsWith('Review and send'))
    assert.equal(await value(),'One & two')
    assert.equal(await p.evaluate(()=>window.sent),undefined)
    await panel.fill('#draft','Another')
    await panel.click('#insert')
    await panel.waitForFunction(()=>document.querySelector('#info').textContent.startsWith('Draft preserved'))
    assert.equal(await value(),'One & two')
    await field.fill('')
    const answers=await panel.evaluate(async()=>{
      const tab=Number(new URLSearchParams(location.search).get('tab'))
      const msg=data=>chrome.tabs.sendMessage(tab,data)
      const {session}=await msg({type:'probe'})
      const command={type:'insert',session,auto:true,text:'Second turn',id:'same-id'}
      return [await msg(command),await msg(command)]
    })
    assert.equal(answers[1],'Already handled.')
    assert.equal(await p.evaluate(()=>window.sent),1)
    if(host==='muse.ai'){
      assert.equal(await p.locator('input').inputValue(),'')
      await panel.click('summary')
      await panel.click('#demo')
      await panel.waitForFunction(()=>['Ready','Error'].includes(document.querySelector('#status').textContent))
      console.log('Camera:',await panel.innerText('#info'))
      assert.equal(await panel.innerText('#status'),'Ready')
      await panel.evaluate(()=>window.track=document.querySelector('video').srcObject.getVideoTracks()[0])
      await panel.click('#end')
      assert.equal(await panel.evaluate(()=>window.track.readyState),'ended')
      // Only in this disposable extension page: replay provider packets and hand motion.
      await panel.evaluate(async()=>{
        const {HandLandmarker}=await import('./vision/vision_bundle.mjs')
        let frame=0, turn=0
        HandLandmarker.prototype.detectForVideo=()=>{
          if(!window.moving) return {landmarks:[]}
          return {landmarks:[Array(21).fill({x:0.25+0.12*(frame++%2),y:0.4})]}
        }
        const fetchLocal=window.fetch
        window.fetch=(url,options)=>{
          if(String(url)==='http://127.0.0.1:8791/session') return Promise.resolve(Response.json({secret:'fixture',iceServers:[]}))
          if(String(url).includes('api.sign-speak.com')) return Promise.resolve(new Response('answer',{status:201}))
          return fetchLocal(url,options)
        }
        class Channel extends EventTarget {
          readyState='open'
          emit(event){this.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(event)}))}
          send(raw){
            const event=JSON.parse(raw)
            if(event.type==='slr.start'){
              turn++
              this.emit({type:'slr.started',client_event_id:event.event_id})
              this.emit({type:'slr.transcript.delta',item_id:String(turn),text:'Interim'})
            }else{
              const done={type:'slr.transcript.done',item_id:String(turn),text:'Signed turn '+turn}
              this.emit(done);this.emit(done)
            }
          }
          close(){}
        }
        window.RTCPeerConnection=class extends EventTarget {
          iceGatheringState='complete'
          localDescription={sdp:'offer'}
          createDataChannel(){return this.channel=new Channel()}
          addTransceiver(){return {sender:{replaceTrack:async()=>{}}}}
          async createOffer(){}
          async setLocalDescription(){}
          async setRemoteDescription(){this.channel.emit({type:'session.admitted'})}
          close(){window.peerClosed=true}
        }
      })
      await panel.click('#start')
      await panel.getByText('Ready',{exact:true}).waitFor()
      for(let i=1;i<=2;i++){
        await field.fill('')
        if(i===2) await panel.check('#auto')
        await panel.evaluate(()=>window.moving=true)
        await panel.waitForFunction(()=>document.querySelector('#draft').value==='Interim')
        await panel.waitForTimeout(1000)
        await panel.evaluate(()=>window.moving=false)
        await panel.getByText('Ready',{exact:true}).waitFor()
        assert.equal(await value(),'Signed turn '+i)
        assert.equal(await p.evaluate(()=>window.sent),i)
      }
      await panel.click('#end')
      assert.equal(await panel.evaluate(()=>window.peerClosed),true)
      console.log('Mock Live: two turns, one optional send, duplicate final ignored, peer closed')
      await panel.evaluate(()=>navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Denied','NotAllowedError')})
      await panel.click('#start')
      await panel.getByText(/Camera blocked/).waitFor()
    }
    await panel.close()
    console.log(host,'OK')
  }
 }finally{await ctx.close()}
}
run().catch(e=>{console.error(e.message.slice(0,420),e.stack.split('\n').filter(l=>l.includes('smoke')).slice(-2));process.exitCode=1})
